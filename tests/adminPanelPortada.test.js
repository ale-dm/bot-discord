// 🛠️ Portada por secciones del panel admin (#1346): cabecera dibujada, 7 filas con resumen y «Abrir ▸», Auditoría
// y Refrescar, y las cuatro pantallas intermedias. Comprueba que todo lo de antes sigue a dos pulsaciones y se vuelve,
// los resúmenes con y sin datos, el fallo de un resumen o del dibujo, el mensaje antiguo, Refrescar dos veces por el
// adaptador real, la limpieza de adjunto y los límites V2.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const portada = require("../src/adminPanel/portada");
const bancoHome = require("../src/adminPanel/bancoHome");
const { fmtNumero } = require("../src/core/formato");
const intermedias = require("../src/adminPanel/intermedias");
const repoDinero = require("../src/repositorios/dinero");
const xp = require("../src/systems/xpSystem");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const tautulliClient = require("../src/services/tautulliClient");
const sugerencias = require("../src/systems/sugerencias");
const adminAudit = require("../src/systems/adminAudit");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones } = require("./helpers/v2");

const EPHEMERAL = MessageFlags.Ephemeral;
const G = "g-admin-portada";
const INTERMEDIAS = ["paneladmin_bank_home", "paneladmin_niveles_pase_home", "paneladmin_media_home", "paneladmin_sistema_home"];
const DESTINOS = {
    paneladmin_bank_home: [
        "paneladmin_bank_modificar",
        "paneladmin_bank_resetear",
        "paneladmin_bank_borrarhistorial",
        "paneladmin_bank_historialglobal",
        "paneladmin_bank_buscarusuario",
    ],
    paneladmin_niveles_pase_home: ["paneladmin_levels_home", "paneladmin_pase_home"],
    paneladmin_media_home: ["paneladmin_plex_home", "paneladmin_seerr_home", "paneladmin_com_home"],
    paneladmin_sistema_home: ["paneladmin_sis_home", "paneladmin_sonidos_home"],
};
const DIRECTOS = ["paneladmin_cat_home", "paneladmin_apu_home", "paneladmin_cfg_home", "paneladmin_audit"];

function interaccion(extra = {}) {
    const { message: extraMessage, ...resto } = extra;
    return {
        customId: "paneladmin_home",
        guildId: G,
        guild: {
            id: G,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        user: { id: "admin", username: "admin", tag: "admin#1" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
        },
        message: { id: "msg-1", flags: FLAG_V2, attachments: [], components: [], ...extraMessage },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...resto,
    };
}

const ultimo = (mock) => mock.mock.calls.at(-1)?.[0];

function comprobarLimites(payload) {
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
}

async function abrir(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    return { i, payload: ultimo(i.editReply) || ultimo(i.update) || ultimo(i.followUp) || ultimo(i.reply) };
}

async function abrirPortada(extra = {}) {
    const i = interaccion({ customId: "", isButton: () => false, ...extra });
    await paneladmin.run(i.client, i);
    return { i, payload: ultimo(i.editReply) };
}

beforeEach(() => {
    limpiarCachesImagen();
    db.prepare("DELETE FROM tienda").run();
    db.prepare("DELETE FROM objeto").run();
    db.prepare("DELETE FROM banco").run();
    db.prepare("DELETE FROM historial").run();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("la portada lleva cabecera dibujada, las 7 filas con su resumen, Auditoría y Refrescar", async () => {
    const { i, payload } = await abrirPortada();
    expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.attachments).toEqual([]);
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toMatch(/^paneladmin-portada-[0-9a-f]+\.png$/);
    const t = texto(payload);
    expect(t).toContain("🗂️ Secciones");
    for (const titulo of [
        "Banco y economía",
        "Niveles y pase",
        "Catálogo y tienda",
        "Apuestas",
        "Plex, Seerr y comunidad",
        "Configuración global",
        "Sistema y sonidos",
    ]) {
        expect(t).toContain(titulo);
    }
    expect(t).toContain("moderación, calendario, elecciones, tickets y sorteos");
    const todos = ids(payload);
    expect(todos).toEqual(expect.arrayContaining([...INTERMEDIAS, ...DIRECTOS, "paneladmin_home"]));
    expect(botones(payload).find((b) => b.custom_id === "paneladmin_audit").label).toBe("🧾 Auditoría");
    expect(botones(payload).find((b) => b.custom_id === "paneladmin_home").label).toBe("🔄 Refrescar");
    expect(botones(payload).filter((b) => b.label === "Abrir ▸")).toHaveLength(7);
    comprobarLimites(payload);
});

test("abrir la portada o las intermedias no apunta auditoría nueva", async () => {
    const spy = jest.spyOn(adminAudit, "logAdminAction");
    await abrirPortada();
    await abrir("paneladmin_home");
    for (const id of INTERMEDIAS) await abrir(id);
    expect(spy).not.toHaveBeenCalled();
});

test("las intermedias tienen su cabecera, cada destino en su fila y vuelta a la portada", async () => {
    const { payload: dePortada } = await abrirPortada();
    const idsPortada = ids(dePortada);
    for (const id of INTERMEDIAS) {
        expect(idsPortada).toContain(id);
        const { payload } = await abrir(id);
        expect(payload.files).toHaveLength(1);
        expect(texto(payload)).toContain("Secciones");
        expect(ids(payload)).toEqual(expect.arrayContaining([...DESTINOS[id], "paneladmin_home"]));
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_home").label).toBe("◀ Panel principal");
        comprobarLimites(payload);
    }
});

test("todo lo que estaba en la portada sigue a dos pulsaciones y cada sección vuelve a la portada", async () => {
    const { payload: dePortada } = await abrirPortada();
    const idsPortada = ids(dePortada);
    for (const id of DIRECTOS) expect(idsPortada).toContain(id);

    // Un segundo clic en cada intermedia llega a su destino.
    for (const [intermedia, destinos] of Object.entries(DESTINOS)) {
        const { payload } = await abrir(intermedia);
        expect(ids(payload)).toEqual(expect.arrayContaining(destinos));
    }

    // Las acciones de banco responden al segundo clic (pantalla en el panel, privado o formulario).
    for (const accion of DESTINOS.paneladmin_bank_home) {
        const i = interaccion({ customId: accion });
        await paneladmin.handleButton(i.client, i);
        const respuestas =
            i.showModal.mock.calls.length + i.reply.mock.calls.length + i.editReply.mock.calls.length + i.update.mock.calls.length;
        expect(respuestas).toBeGreaterThan(0);
    }

    // Cada pantalla de sección tiene una vuelta que lleva a la portada en uno o dos saltos.
    const pantallas = [
        ...DESTINOS.paneladmin_niveles_pase_home,
        ...DESTINOS.paneladmin_media_home,
        ...DESTINOS.paneladmin_sistema_home,
        ...DIRECTOS,
    ];
    for (const pantalla of pantallas) {
        const { payload } = await abrir(pantalla);
        const botonesPantalla = ids(payload);
        const vuelveDirecto = botonesPantalla.includes("paneladmin_home");
        expect({ pantalla, vuelve: vuelveDirecto || botonesPantalla.includes("paneladmin_cfg_home") }).toEqual({
            pantalla,
            vuelve: true,
        });
    }
    const { payload: otraPortada } = await abrir("paneladmin_home");
    expect(ids(otraPortada)).toEqual(expect.arrayContaining(INTERMEDIAS));
});

test("la intermedia de banco muestra el resumen de usuarios, saldos y movimientos", async () => {
    db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES ('u-uno', 1200, 350, 0)").run();
    db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES ('u-dos', 300, 50, 0)").run();
    const movimiento = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Prueba', 10, 'otro')");
    movimiento.run("u-uno", new Date().toISOString());
    movimiento.run("u-dos", new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString());

    const { payload } = await abrir("paneladmin_bank_home");
    const t = texto(payload);
    expect(t).toContain("📊 Resumen del banco");
    expect(t).toContain(`Usuarios banco: ${fmtNumero(2)}`);
    expect(t).toContain(`Total en banco: ${fmtNumero(1500)}`);
    expect(t).toContain(`Total en efectivo: ${fmtNumero(400)}`);
    expect(t).toContain(`Movimientos: ${fmtNumero(2)} en total · ${fmtNumero(1)} hoy`);
    expect(ids(payload)).toEqual(expect.arrayContaining([...DESTINOS.paneladmin_bank_home, "paneladmin_home"]));
    comprobarLimites(payload);
});

test("si falla la consulta del resumen del banco, la intermedia sale igual con un texto neutro", async () => {
    jest.spyOn(repoDinero, "sumaEfectivo").mockImplementation(() => {
        throw new Error("BD rota");
    });
    const { payload } = await abrir("paneladmin_bank_home");
    const t = texto(payload);
    expect(t).toContain("📊 Resumen del banco");
    expect(t).toContain(bancoHome.SIN_RESUMEN);
    expect(ids(payload)).toEqual(expect.arrayContaining([...DESTINOS.paneladmin_bank_home, "paneladmin_home"]));
    expect(texto(payload)).toContain("Modificar saldo");
    comprobarLimites(payload);
});

test("servidor sin datos: los resúmenes se leen bien con ceros y plurales", async () => {
    const g = "g-portada-vacio";
    const { payload } = await abrirPortada({ guildId: g, guild: { id: g, name: "Vacío" } });
    const t = texto(payload);
    expect(t).toContain("0 cuentas · 0 🪙 en banco · 0 movimientos hoy");
    expect(t).toContain("0 recompensas · 0 ignorados · pase de batalla activo");
    expect(t).toContain("0 objetos · 0 en oferta · 0 agotados");
    expect(t).toContain("0 partidos con apuestas pendientes · 0 quinielas abiertas");
    expect(t).toContain("0 vinculados · 0 canales permitidos · 0 sugerencias pendientes");
    expect(t).toContain("Base de datos OK · 0 errores · 0 sonidos · alertas activas");
    expect(t).not.toMatch(/undefined|null|NaN/);
});

test("con un dato en cada sección los resúmenes usan el singular", async () => {
    const g = "g-portada-uno";
    const u = "u-portada-uno";
    db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, 500, 100, 0)").run(u);
    db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Prueba', 10, 'otro')").run(
        u,
        new Date().toISOString(),
    );
    xp.setReward(g, 5, "123456789012345678", "Rol");
    xp.addIgnoredChannel(g, "223456789012345678", "general");
    guildSettings.setSetting(g, "pase.activo", false);
    const objetoId = db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, efecto) VALUES ('Objeto', 'x', 'consumible', 'monedas:1')")
        .run().lastInsertRowid;
    db.prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, 100, 0, 10, ?, ?)").run(
        objetoId,
        Date.now() - 60_000,
        Date.now() + 60_000,
    );
    const ahora = new Date().toISOString();
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte) VALUES ('m-uno', 'A', 'B', ?, 'abierto', 'laliga')",
    ).run(ahora);
    db.prepare(
        "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, 'm-uno', 'home', 10, 2, 0)",
    ).run(u);
    db.prepare("INSERT INTO quinielas (deporte, jornada, estado, creador_id, creada_en) VALUES ('laliga', 'J1', 'abierta', ?, ?)").run(
        u,
        ahora,
    );
    plexLinks.setLink(g, u, "plex-1", "PlexUno");
    tautulliClient.addAllowedChannel(g, "323456789012345678", "general");
    expect(sugerencias.crear({ guildId: g, userId: u, texto: "Una idea buena para el servidor" }).ok).toBe(true);
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Risa', 'risa.mp3', ?, 0)").run(g, u);

    const { payload } = await abrirPortada({ guildId: g, guild: { id: g, name: "Con datos" } });
    const t = texto(payload);
    expect(t).toContain("1 cuenta · 500 🪙 en banco · 1 movimiento hoy");
    expect(t).toContain("1 recompensa · 1 ignorado · pase de batalla desactivado");
    expect(t).toContain("1 objeto · 1 en oferta · 1 agotado");
    expect(t).toContain("1 partido con apuestas pendientes · 1 quiniela abierta");
    expect(t).toContain("1 vinculado · 1 canal permitido · 1 sugerencia pendiente");
    expect(t).toContain("1 sonido");
});

test("si falla el dibujo, la portada sale sin imagen, con su título de texto y todas las filas", async () => {
    dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
    const { payload } = await abrirPortada();
    expect(payload.files).toBeUndefined();
    expect(payload.attachments).toEqual([]);
    expect(JSON.stringify(payload.components[0].toJSON())).not.toContain('"type":12');
    const t = texto(payload);
    expect(t).toContain("## 🛠️ Panel Admin");
    expect(t).toContain("-# Bosque Encantado");
    expect(t).toContain("Banco y economía");
    expect(ids(payload)).toEqual(expect.arrayContaining([...INTERMEDIAS, ...DIRECTOS]));
    comprobarLimites(payload);
});

test("si falla un resumen, solo esa fila sale con un texto neutro y la portada no se cae", async () => {
    jest.spyOn(repoDinero, "totalCuentas").mockImplementation(() => {
        throw new Error("BD rota");
    });
    const { payload } = await abrirPortada();
    const t = texto(payload);
    expect(t).toContain("Banco y economía");
    expect(t).toContain(portada.SIN_RESUMEN);
    expect(t).toContain("0 objetos · 0 en oferta · 0 agotados");
    expect(ids(payload)).toContain("paneladmin_bank_home");
    comprobarLimites(payload);
});

test("sin permiso de admin no abre la portada ni las intermedias", async () => {
    const sinPermiso = { has: () => false };
    const i = interaccion({ isButton: () => false, customId: "", memberPermissions: sinPermiso });
    await paneladmin.run(i.client, i);
    expect(i.reply).toHaveBeenCalledWith({
        content: "No tienes permisos para usar este comando.",
        flags: EPHEMERAL,
    });
    expect(i.deferReply).not.toHaveBeenCalled();

    const b = interaccion({ customId: "paneladmin_bank_home", memberPermissions: sinPermiso });
    await paneladmin.handleButton(b.client, b);
    expect(b.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
    expect(b.deferUpdate).not.toHaveBeenCalled();
    expect(b.update).not.toHaveBeenCalled();
});

test("un mensaje antiguo pasa a V2 limpio al pulsar la portada y, si Discord no deja editarlo, se abre en privado", async () => {
    const viejo = { id: "msg-viejo", flags: 0, content: "texto viejo", embeds: [{ data: { title: "Panel antiguo" } }], attachments: [] };
    const a = interaccion({ customId: "paneladmin_home", message: viejo });
    await paneladmin.handleButton(a.client, a);
    expect(a.deferUpdate).toHaveBeenCalledWith();
    const p1 = ultimo(a.editReply);
    expect(p1.flags & FLAG_V2).toBe(FLAG_V2);
    expect(p1.flags & EPHEMERAL).toBe(0);
    expect(p1.content).toBeNull();
    expect(p1.embeds).toEqual([]);
    expect(p1.attachments).toEqual([]);
    expect(p1.attachments).not.toBe(viejo.attachments);
    expect(ids(p1)).toContain("paneladmin_bank_home");
    comprobarLimites(p1);

    const b = interaccion({
        customId: "paneladmin_home",
        message: viejo,
        editReply: jest.fn(async () => {
            throw new Error("Cannot edit message");
        }),
    });
    await paneladmin.handleButton(b.client, b);
    const privado = ultimo(b.followUp);
    expect(privado.flags & FLAG_V2).toBe(FLAG_V2);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(ids(privado)).toContain("paneladmin_bank_home");
    comprobarLimites(privado);
});

test("Refrescar dos veces seguidas reutiliza el adjunto de la cabecera sin perder la imagen", async () => {
    const mensaje = { id: "msg-refrescar", flags: FLAG_V2, attachments: [], components: [] };
    const ediciones = [];
    const nueva = () =>
        interaccion({
            customId: "paneladmin_home",
            message: mensaje,
            editReply: jest.fn(async (payload) => {
                ediciones.push(payload);
                mensaje.attachments = payload.files?.length
                    ? payload.files.map((f, idx) => ({ id: `att-${ediciones.length}-${idx}`, filename: f.name }))
                    : (payload.attachments || []).map((a) => ({ ...a }));
                return { id: "resp" };
            }),
        });
    const a = nueva();
    await paneladmin.handleButton(a.client, a);
    const b = nueva();
    await paneladmin.handleButton(b.client, b);
    const [primera, segunda] = ediciones;
    expect(primera.files).toHaveLength(1);
    expect(primera.attachments).toEqual([]);
    expect(segunda.files).toBeUndefined();
    expect(segunda.attachments).toEqual([{ id: "att-1-0", filename: primera.files[0].name }]);
    expect(JSON.stringify(segunda.components[0].toJSON())).toContain(`attachment://${primera.files[0].name}`);
    expect(segunda.content).toBeNull();
    expect(segunda.embeds).toEqual([]);
    expect(dibujoAdmin.renderizarCabecera).toHaveBeenCalledTimes(1);
    comprobarLimites(segunda);
});

test("pasar de la portada a una pantalla sin imagen limpia el adjunto anterior", async () => {
    const mensaje = { id: "msg-cambio", flags: FLAG_V2, attachments: [], components: [] };
    const actualizados = [];
    const conImagen = interaccion({
        customId: "paneladmin_home",
        message: mensaje,
        editReply: jest.fn(async (payload) => {
            mensaje.attachments = payload.files?.length
                ? payload.files.map((f, idx) => ({ id: `att-portada-${idx}`, filename: f.name }))
                : (payload.attachments || []).map((a) => ({ ...a }));
        }),
    });
    await paneladmin.handleButton(conImagen.client, conImagen);
    expect(mensaje.attachments).toHaveLength(1);

    const catalogo = interaccion({
        customId: "paneladmin_cat_home",
        message: mensaje,
        update: jest.fn(async (payload) => {
            actualizados.push(payload);
            mensaje.attachments = (payload.attachments || []).map((a) => ({ ...a }));
        }),
    });
    await paneladmin.handleButton(catalogo.client, catalogo);
    const nueva = actualizados[0];
    expect(nueva.flags & FLAG_V2).toBe(FLAG_V2);
    expect(nueva.content).toBeNull();
    expect(nueva.embeds).toEqual([]);
    expect(nueva.attachments).toEqual([]);
    expect(nueva.attachments).not.toBe(mensaje.attachments);
    expect(nueva.files).toBeUndefined();
    expect(JSON.stringify(nueva.components[0].toJSON())).not.toContain('"type":12');
    expect(texto(nueva)).toContain("Catálogo de objetos");
    expect(mensaje.attachments).toEqual([]);
});

test("la portada y las cuatro intermedias caben en 40 componentes y 4.000 caracteres con nombre largo", async () => {
    const gremio = "Servidor con un nombre larguísimo ".repeat(12);
    const extra = {
        guild: { id: G, name: gremio, members: { cache: new Map() }, roles: { cache: new Map() }, channels: { cache: new Map() } },
    };
    const { payload: dePortada } = await abrirPortada(extra);
    comprobarLimites(dePortada);
    for (const id of INTERMEDIAS) {
        const { payload } = await abrir(id, extra);
        expect(payload.files).toHaveLength(1);
        comprobarLimites(payload);
    }
    for (const id of INTERMEDIAS) {
        const payload = intermedias.buildIntermedia(id, { gremio });
        comprobarLimites(payload);
    }
});

test("si falla después de deferReply, run avisa editando la respuesta en vez de quedarse pensando", async () => {
    const i = interaccion({ isButton: () => false, customId: "" });
    const guild = i.guild;
    let fallar = false;
    Object.defineProperty(i, "guild", {
        get: () => {
            if (fallar) throw new Error("fallo después del deferReply");
            return guild;
        },
    });
    i.deferReply.mockImplementation(async () => {
        i.deferred = true;
        fallar = true;
    });
    await paneladmin.run(i.client, i);
    expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
    expect(i.editReply).toHaveBeenCalledWith({ content: "Error al abrir panel admin." });
    expect(i.reply).not.toHaveBeenCalled();
});

test("si falla después de deferUpdate, la portada y las intermedias avisan con followUp efímero", async () => {
    for (const customId of ["paneladmin_home", "paneladmin_bank_home", "paneladmin_niveles_pase_home"]) {
        const i = interaccion({ customId });
        const guild = i.guild;
        let fallar = false;
        Object.defineProperty(i, "guild", {
            get: () => {
                if (fallar) throw new Error("fallo después del deferUpdate");
                return guild;
            },
        });
        i.deferUpdate.mockImplementation(async () => {
            i.deferred = true;
            fallar = true;
        });
        await paneladmin.handleButton(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledWith({ content: "Error al procesar botón.", flags: EPHEMERAL });
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
    }
});

test("si ya se había respondido y falla después, el panel avisa con followUp efímero", async () => {
    const i = interaccion({
        customId: "paneladmin_home",
        replied: true,
        memberPermissions: {
            get has() {
                throw new Error("permisos rotos");
            },
        },
    });
    await paneladmin.handleButton(i.client, i);
    expect(i.followUp).toHaveBeenCalledWith({ content: "Error al procesar botón.", flags: EPHEMERAL });
    expect(i.reply).not.toHaveBeenCalled();
});
