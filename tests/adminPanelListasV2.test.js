// 🛠️ Panel admin en Components V2 (#1344): ninguna pantalla pierde datos por el recorte del adaptador. Las listas y
// textos largos se paginan o reciben presupuesto, caben en 40 componentes y 4.000 caracteres contando etiquetas, y
// todas las páginas (también las que ya no existen o tras borrar algo) se pueden ver y pulsar. Todo pasa por el router.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const adminAudit = require("../src/systems/adminAudit");
const guildSettings = require("../src/systems/guildSettings");
const perfiles = require("../src/systems/duende/perfiles");
const xp = require("../src/systems/xpSystem");
const ventajas = require("../src/systems/ventajas");
const sugerencias = require("../src/systems/sugerencias");
const impuestos = require("../src/systems/impuestos");
const sueldos = require("../src/systems/sueldos");
const plexLinks = require("../src/systems/plexLinks");
const vozDiccionario = require("../src/systems/vozDiccionario");
const sorteos = require("../src/systems/sorteos");
const rolesTemporales = require("../src/systems/rolesTemporales");
const calendario = require("../src/systems/calendario");
const moderacion = require("../src/systems/moderacion");
const programados = require("../src/systems/mensajesProgramados");
const codigos = require("../src/systems/codigos");
const tareas = require("../src/core/tareasRegistro");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1344-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };

function servidor(guildId) {
    return {
        id: guildId,
        name: guildId,
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function interaccion(extra = {}) {
    const guildId = extra.guildId || nuevoServidor();
    return {
        customId: "",
        guildId,
        guild: servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: PERMISOS,
        member: { permissions: PERMISOS },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            contextMenus: new Map(),
            guilds: { cache: new Map() },
        },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & MessageFlags.Ephemeral }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({
        nombre,
        caracteres: true,
    });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) expect(sel.options.length).toBeLessThanOrEqual(25);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    const guildId = extra.guildId || i.guildId;
    const payload = await (async () => {
        await paneladmin.handleButton(i.client, { ...i, guild: servidor(guildId) });
        return ultimo(i.editReply) || ultimo(i.update);
    })();
    expect(payload).toBeDefined();
    expect(ultimo(i.reply)?.content || "").not.toContain("Error al procesar");
    return payload;
}

/** Recorre una pantalla siguiendo el botón ▶ hasta que no queda siguiente página. */
async function recorrer(primerId, nombre, extra = {}) {
    const vistas = [];
    let id = primerId;
    for (let pagina = 0; pagina < 60 && id; pagina++) {
        const payload = await pulsar(id, extra);
        comprobarV2(payload, `${nombre} p${pagina}`);
        vistas.push(payload);
        const siguiente = botones(payload).find((b) => b.label === "▶" && !b.disabled);
        id = siguiente?.custom_id;
    }
    expect(vistas.length).toBeGreaterThan(0);
    return vistas;
}

const todoElTexto = (vistas) => vistas.map(texto).join("\n");

afterEach(() => jest.restoreAllMocks());

describe("perfiles del Duende", () => {
    beforeEach(() => {
        db.exec("DELETE FROM duende_perfiles");
        db.exec("DELETE FROM duende_apodos");
    });

    test("sin perfiles se ve el aviso y no hay página siguiente", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_perfiles_home", { guildId: g });
        comprobarV2(p, "perfiles vacío");
        expect(texto(p)).toContain("No hay perfiles todavía.");
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });

    test("con una descripción de 4.000 y 15 notas largas la ficha se pagina entera y sin recortes", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "rau" }, "Raúl");
        const descripcion = ("INICIO " + "palabra ".repeat(600)).slice(0, 3996) + " FIN";
        expect(descripcion).toHaveLength(4000);
        const notas = Array.from({ length: perfiles.MAX_NOTAS }, (_, i) => `N${String(i + 1).padStart(2, "0")} ` + "n".repeat(196));
        expect(
            perfiles.actualizarPerfil(perfil.id, { nombre: "Raúl", username: "rau", discordId: "123456789012345678", descripcion, notas })
                .ok,
        ).toBe(true);

        const vistas = await recorrer(`paneladmin_perfiles_volver_${perfil.id}`, "ficha de perfil", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain("INICIO");
        expect(todo).toContain("FIN");
        expect(todo).toContain("N15");
        expect(todo).not.toContain("\n…");
        const ultima = await pulsar(`paneladmin_perfiles_pagina_${perfil.id}_99`, { guildId: g });
        comprobarV2(ultima, "ficha página inexistente");
        expect(texto(ultima)).toContain("N15");
    });

    test("80 perfiles se paginan; una página que ya no existe se ajusta a la última", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 80; i++) {
            perfiles.asegurarPerfil(
                { id: String(200000000000000000n + BigInt(i)), username: `u${i}` },
                `Persona ${String(i).padStart(2, "0")}`,
            );
        }
        const vistas = await recorrer("paneladmin_perfiles_home", "perfiles home", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain("Persona 00");
        expect(todo).toContain("Persona 79");

        db.prepare("DELETE FROM duende_perfiles WHERE nombre != ?").run("Persona 79");
        const vieja = await pulsar("paneladmin_perfiles_home_p_29", { guildId: g });
        comprobarV2(vieja, "perfiles página fuera de rango");
        expect(texto(vieja)).toContain("Persona 79");
        expect(texto(vieja)).not.toContain("No hay perfiles todavía.");
    });
});

describe("niveles: recompensas y ventajas", () => {
    test("60 recompensas con descripciones largas se paginan sin perder ninguna", async () => {
        const g = nuevoServidor();
        for (let nivel = 1; nivel <= 60; nivel++) {
            const roleId = `100000000000${String(nivel).padStart(5, "0")}`;
            xp.setReward(g, nivel, roleId, "Rol");
            xp.setRewardDescription(g, nivel, roleId, `Descripción larga ${nivel} ` + "d".repeat(150), "🚶");
        }
        const vistas = await recorrer("paneladmin_levels_rewards", "recompensas de niveles", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        const niveles = new Set([...todo.matchAll(/LVL (\d+)/g)].map((m) => Number(m[1])));
        expect(niveles.size).toBe(60);
    });

    test("ventajas con escalones enormes se paginan y el selector sigue teniendo todas", async () => {
        const g = nuevoServidor();
        const largos = Array.from({ length: 20 }, (_, i) => [i * 10 + 1, 123456789]);
        for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(g, clave, largos);
        const vistas = await recorrer("paneladmin_levels_ventajas", "ventajas por nivel", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const ventaja of Object.values(ventajas.VENTAJAS)) expect(todo).toContain(ventaja.nombre);
        const menu = selects(vistas[0])[0];
        expect(menu.options.map((o) => o.value)).toEqual(Object.keys(ventajas.VENTAJAS));
        for (const opcion of menu.options) expect(opcion.label.length).toBeLessThanOrEqual(100);
    });
});

describe("comunidad: revisar sugerencias", () => {
    test("25 sugerencias largas se paginan y todas se pueden elegir", async () => {
        const g = nuevoServidor();
        const creadas = [];
        for (let i = 0; i < 25; i++) {
            const r = sugerencias.crear({ guildId: g, userId: `autor${i}`, texto: `Sugerencia ${i} ` + "s".repeat(900) });
            expect(r.ok).toBe(true);
            creadas.push(r.sugerencia.id);
        }
        const vistas = await recorrer("paneladmin_com_revisar", "revisar sugerencias", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const id of creadas) expect(todo).toContain(`**#${id}**`);
        const filas = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_com_sug_ver_")),
        );
        expect(new Set(filas).size).toBe(25);
        const vieja = await pulsar("paneladmin_com_revisar_p_99", { guildId: g });
        comprobarV2(vieja, "revisar página fuera de rango");
        expect(botones(vieja).some((b) => b.custom_id.startsWith("paneladmin_com_sug_ver_"))).toBe(true);
    });
});

describe("impuestos y sueldos", () => {
    test("100 reglas de impuesto se paginan y se pueden ver todas", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        for (let i = 0; i < 99; i++) {
            impuestos.anadirRegla(g, { base: i % 2 ? "compra" : "ingreso", porcentaje: (i % 90) + 1, destino: "bote" });
        }
        const reglas = impuestos.listarReglas(g);
        expect(reglas).toHaveLength(100);
        const vistas = await recorrer("paneladmin_impuestos_home", "motor de impuestos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        const nombres = new Set([...todo.matchAll(/`#(\d+)`/g)].map((m) => Number(m[1])));
        expect(nombres.size).toBe(100);
    });

    test("80 sueldos por rol se paginan sin perder ninguno", async () => {
        const g = nuevoServidor();
        const idsRoles = [];
        for (let i = 0; i < 80; i++) {
            const roleId = String(100000000000000000n + BigInt(i));
            expect(sueldos.fijar(g, roleId, i + 1).ok).toBe(true);
            idsRoles.push(roleId);
        }
        const vistas = await recorrer("paneladmin_impuestos_sueldos", "sueldos por rol", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        const roles = new Set([...todo.matchAll(/<@&(\d+)>/g)].map((m) => m[1]));
        expect(roles.size).toBe(80);
        expect(todo).toContain(`<@&${idsRoles[0]}>`);
        expect(todo).toContain(`<@&${idsRoles.at(-1)}>`);
    });
});

describe("Plex", () => {
    test("40 vínculos con nombres largos se paginan sin perder ninguno", async () => {
        const g = nuevoServidor();
        const nombres = [];
        for (let i = 0; i < 40; i++) {
            const nombre = (`Plex ${String(i).padStart(2, "0")} ` + "p".repeat(80)).slice(0, 100);
            plexLinks.setLink(g, String(300000000000000000n + BigInt(i)), String(i + 1), nombre);
            nombres.push(nombre);
        }
        const vistas = await recorrer("paneladmin_plex_vinculos", "Plex vínculos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const nombre of nombres) expect(todo).toContain(nombre);
        expect(todo).toContain("**Vinculados (40)**");
    });

    test("sin vínculos Plex lo dice en una sola página", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_plex_vinculos", { guildId: g });
        comprobarV2(p, "Plex vínculos vacío");
        expect(texto(p)).toContain("Nadie vinculado todavía.");
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });
});

describe("Config Global: ACL, probabilidad, diccionario y códigos", () => {
    test("100 reglas ACL se paginan y muestran todas", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 100; i++) {
            guildSettings.setCommandAcl(g, `cmd${String(i).padStart(3, "0")}`, {
                enabled: i % 2 === 0,
                allowedChannels: i % 3 ? ["100000000000000001", "100000000000000002"] : [],
                allowedRoles: i % 2 ? ["200000000000000001"] : [],
            });
        }
        const vistas = await recorrer("paneladmin_cfg_acl", "ACL", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        const comandos = new Set([...todo.matchAll(/cmd(\d{3})/g)].map((m) => m[1]));
        expect(comandos.size).toBe(100);
    });

    test("50 entradas del diccionario con los textos al máximo se paginan enteras y el selector sigue paginado", async () => {
        const g = nuevoServidor();
        const creadas = [];
        for (let i = 0; i < 50; i++) {
            const escrito = (String(i).padStart(2, "0") + "e".repeat(48)).slice(0, vozDiccionario.MAX_ESCRITO);
            const pronunciado = ("p".repeat(95) + String(i).padStart(5, "0")).slice(0, vozDiccionario.MAX_PRONUNCIADO);
            const r = vozDiccionario.guardar(g, { escrito, pronunciado });
            expect(r.ok).toBe(true);
            creadas.push({ escrito, pronunciado });
        }
        const vistas = await recorrer("paneladmin_cfg_duende_dicc", "diccionario", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain(creadas[0].pronunciado);
        expect(todo).toContain(creadas.at(-1).pronunciado);

        const elegir = await recorrer("paneladmin_cfg_duende_dicc_edit", "elegir entrada", { guildId: g });
        expect(elegir.length).toBeGreaterThan(1);
        const opciones = elegir.flatMap((p) => selects(p).flatMap((s) => s.options.map((o) => o.value)));
        expect(new Set(opciones).size).toBe(50);
        for (const p of elegir) for (const sel of selects(p)) for (const o of sel.options) expect(o.label.length).toBeLessThanOrEqual(100);
    });

    test("150 códigos canjeables se paginan y se pueden ver todos", async () => {
        db.prepare("DELETE FROM codigos_canjes").run();
        db.prepare("DELETE FROM codigos").run();
        for (let i = 0; i < 150; i++)
            expect(codigos.crear({ codigo: `C${String(i).padStart(4, "0")}`, monedas: 100, usosMax: 5 }).ok).toBe(true);
        const g = nuevoServidor();
        const vistas = await recorrer("paneladmin_cat_codigos", "códigos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain("`C0000`");
        expect(todo).toContain("`C0149`");
    });
});

describe("sonidos propuestos", () => {
    test("25 propuestas con el nombre al máximo se paginan por filas y todas se pueden revisar", async () => {
        const g = nuevoServidor();
        const nombres = [];
        const insertar = db.prepare("INSERT INTO sonido_propuestas (guildId, userId, nombre, archivo, creado_en) VALUES (?, ?, ?, ?, ?)");
        for (let i = 0; i < 25; i++) {
            const nombre = (`Propuesta ${String(i).padStart(2, "0")} ` + "s".repeat(40)).slice(0, 32);
            insertar.run(g, `autor${i}`, nombre, `propuesta-${i}.mp3`, Date.now() + i);
            nombres.push(nombre);
        }
        const vistas = await recorrer("paneladmin_sonidos_prop", "propuestas de sonidos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const nombre of nombres) expect(todo).toContain(nombre);
        const revisar = vistas
            .flatMap((p) => botones(p).map((b) => b.custom_id))
            .filter((id) => /^paneladmin_sonidos_prop_ver_\d+$/.test(id));
        expect(new Set(revisar).size).toBe(25);
    });
});

describe("listas de gestión: sorteos, roles temporales, calendario y moderación", () => {
    test("21 sorteos activos se paginan y cada uno tiene su botón de cancelar", async () => {
        const g = nuevoServidor();
        const idsSorteos = [];
        for (let i = 0; i < 21; i++) {
            const r = sorteos.crear({
                guildId: g,
                channelId: "canal-sorteos",
                premioTipo: "dinero",
                premioValor: 100 + i,
                premioNombre: "",
                ganadores: 1,
                horas: 24,
                creadorId: ADMIN,
            });
            expect(r.ok).toBe(true);
            idsSorteos.push(r.sorteo.id);
        }
        const vistas = await recorrer("paneladmin_cfg_sorteos", "sorteos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const cancelar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cfg_sorteos_cancel_")),
        );
        expect(new Set(cancelar).size).toBe(21);
        for (const id of idsSorteos) expect(cancelar).toContain(`paneladmin_cfg_sorteos_cancel_${id}`);
    });

    test("30 roles temporales activos se paginan y todos se pueden elegir", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 30; i++) {
            const r = rolesTemporales.registrar({ guildId: g, userId: `u${i}`, roleId: `rol${i}`, porId: ADMIN, dias: 7 });
            expect(r.ok).toBe(true);
        }
        const vistas = await recorrer("paneladmin_rtemp_home", "roles temporales", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain("<@u0>");
        expect(todo).toContain("<@u29>");
        const acciones = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_rtemp_ver_")),
        );
        expect(new Set(acciones).size).toBe(30);
    });

    test("30 eventos propios con títulos largos se paginan sin perder ninguno", async () => {
        const g = nuevoServidor();
        const idsEventos = [];
        for (let i = 0; i < 30; i++) {
            const r = calendario.crearManual(
                {
                    guildId: g,
                    titulo: (`Evento ${String(i).padStart(2, "0")} ` + "t".repeat(90)).slice(0, calendario.TITULO_MAX),
                    fecha: "31/12/2099 22:00",
                    porId: ADMIN,
                },
                Date.parse("2026-01-01T00:00:00.000Z"),
            );
            expect(r.ok).toBe(true);
            idsEventos.push(r.id);
        }
        const vistas = await recorrer("paneladmin_cal_home", "calendario", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const id of idsEventos) expect(todo).toContain(`**#${id}**`);
        const acciones = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cal_borrar_")),
        );
        expect(new Set(acciones).size).toBe(30);
    });

    test("40 personas con strikes y 30 strikes de una persona se paginan sin recortar", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        const idsPersonas = Array.from({ length: 50 }, (_, i) => String(400000000000000000n + BigInt(i)));
        for (let i = 0; i < idsPersonas.length; i++) {
            expect(
                moderacion.avisar({ guildId: g, userId: idsPersonas[i], staffId: "staff", motivo: `Motivo ${i} ` + "m".repeat(80) }, ahora)
                    .ok,
            ).toBe(true);
        }
        const idsStrikes = [];
        for (let i = 0; i < 30; i++) {
            const r = moderacion.avisar({ guildId: g, userId: "ana", staffId: "staff", motivo: `Strike ${i} ` + "s".repeat(80) }, ahora);
            expect(r.ok).toBe(true);
            idsStrikes.push(r.id);
        }
        const home = await recorrer("paneladmin_mod_home", "moderación home", { guildId: g });
        expect(home.length).toBeGreaterThan(1);
        const todoHome = todoElTexto(home);
        expect(todoHome).toContain(`<@${idsPersonas[0]}>`);
        expect(todoHome).toContain(`<@${idsPersonas.at(-1)}>`);

        const persona = await recorrer("paneladmin_mod_ver_ana", "strikes de una persona", { guildId: g });
        expect(persona.length).toBeGreaterThan(1);
        const todoPersona = todoElTexto(persona);
        for (const id of idsStrikes) expect(todoPersona).toContain(`**#${id}**`);
        const opciones = persona.flatMap((p) => selects(p).flatMap((s) => s.options.map((o) => o.value)));
        expect(new Set(opciones).size).toBe(30);
        const vieja = await pulsar("paneladmin_mod_p_ana_99", { guildId: g });
        comprobarV2(vieja, "strikes página fuera de rango");
        expect(texto(vieja)).toContain(`**#${idsStrikes[0]}**`);
    });
});

describe("sistema: auditoría, diagnóstico, tareas y mensajes", () => {
    test("Auditoría con detalles de 5.000 caracteres no pasa de los límites y sigue mostrando las 10 filas", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 10; i++) {
            adminAudit.logAdminAction({ guildId: g, actorId: ADMIN, action: "texto.largo", details: { i, texto: "x".repeat(5000) } });
        }
        const p = await pulsar("paneladmin_audit", { guildId: g });
        comprobarV2(p, "auditoría detalles largos");
        expect(filas(p)).toBeDefined();
        expect(texto(p).split("### • ").length - 1).toBe(10);
    });

    test("el diagnóstico con ajustes largos se pagina sin perder los datos y cabe en los límites de V2", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "logros.disabled_categories", "categoria-muy-larga,".repeat(160));
        guildSettings.setSetting(g, "duende.model", "modelo-" + "m".repeat(300));
        const vistas = await recorrer("paneladmin_sis_home", "diagnóstico del bot", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        expect(todo).toContain("Servidor");
        expect(todo).toContain("Externos");
        expect(todo).toContain("Ajustes");
        expect(todo).toContain("categoria-muy-larga");
        expect(todo).toContain("modelo-" + "m".repeat(50));
    });

    test("25 tareas con nombres de 100 caracteres se paginan y todas se pueden lanzar", async () => {
        const g = nuevoServidor();
        const lista = Array.from({ length: 25 }, (_, i) => ({
            indice: i,
            nombre: (`Tarea ${String(i).padStart(2, "0")} ` + "x".repeat(100)).slice(0, 100),
            expr: "0 * * * *",
            siguiente: Date.now() + 60_000,
            enCurso: false,
            ultima: null,
        }));
        jest.spyOn(tareas, "listar").mockReturnValue(lista);
        const vistas = await recorrer("paneladmin_sis_tareas", "tareas", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = todoElTexto(vistas);
        for (const t of lista) expect(todo).toContain(t.nombre);
        const lanzar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => /^paneladmin_sis_tarea_sel_\d+$/.test(id)),
        );
        expect(new Set(lanzar).size).toBe(25);
    });

    test("20 mensajes programados con destinos largos se paginan y todos se pueden cancelar", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 20; i++) {
            const r = programados.programar({
                guildId: g,
                autorId: ADMIN,
                destinoId: `6000000000000000${String(i).padStart(2, "0")}`,
                destinoNombre: (`Destino ${i} ` + "d".repeat(80)).slice(0, 100),
                texto: "mensaje privado de prueba",
                enviarEn: Date.now() + (i + 1) * 3600_000,
            });
            expect(r.ok).toBe(true);
        }
        const vistas = await recorrer("paneladmin_sis_msgs", "mensajes programados", { guildId: g });
        const todo = todoElTexto(vistas);
        for (let i = 0; i < 20; i++) expect(todo).toContain(`**#${i + 1}**`);
        const cancelar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => /^paneladmin_sis_msgs_cancelar_\d+$/.test(id)),
        );
        expect(new Set(cancelar).size).toBe(20);
        expect(todo).not.toContain("mensaje privado de prueba");
    });
});
