// 📣🎫🎭🎁 Panel admin (#1357): sugerencias, tickets, autoroles y sorteos en Components V2 por filas, con acción
// por elemento, paginación, confirmación con vuelta a la misma página, sin recortes silenciosos, conservando ids,
// permisos, reglas, auditoría, DM y mensajes públicos (que no cambian). Límites reales de V2 (40 y 4.000).
const { MessageFlags, ChannelType } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const sugerencias = require("../src/systems/sugerencias");
const tickets = require("../src/systems/tickets");
const autoroles = require("../src/systems/autoroles");
const sorteos = require("../src/systems/sorteos");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1357-${++n}`;
const ADMIN = "123456789012345678";
let personas = 0;
const persona = () => `autor-1357-${++personas}`;
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

function servidor(guildId, extra = {}) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
        ...extra,
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, guild, ...extra } = {}) {
    const permisos = admin ? PERMISOS : { has: () => false };
    return {
        customId: "",
        guildId,
        guild: guild || servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: permisos,
        member: { permissions: permisos },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
            users: { fetch: async () => ({ send: async () => {} }) },
            channels: { fetch: async () => null },
        },
        message: { id: "msg-1357", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: campos({}),
        values: [],
        ...extra,
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getSelectedChannels: (id) => (valores[id] ? new Map([[valores[id], {}]]) : new Map()),
        getSelectedRoles: (id) => (valores[id] ? new Map([[valores[id], {}]]) : new Map()),
        getSelectedUsers: (id) => (valores[id] ? new Map([[valores[id], {}]]) : new Map()),
        getStringSelectValues: (id) => [valores[id] ?? ""],
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload, nombre = "") {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & EPHEMERAL }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content ?? null }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds ?? [] }).toEqual({ nombre, embeds: [] });
    if (payload.attachments !== undefined) expect({ nombre, adjuntos: payload.attachments }).toEqual({ nombre, adjuntos: [] });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, caracteres: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload, customId);
    return payload;
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload, customId);
    return payload;
}

async function seleccionar(customId, valores, extra = {}) {
    const i = interaccion({ customId, values: valores, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload, customId);
    return payload;
}

const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

async function recorrer(primerId, extra = {}) {
    const vistas = [];
    let id = primerId;
    for (let p = 0; p < 60 && id; p++) {
        const payload = await pulsar(id, extra);
        vistas.push(payload);
        id = siguientePagina(payload);
    }
    return vistas;
}

const textoDe = (vistas) => vistas.map(texto).join("\n");
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;
const ultimaAuditoria = (guildId, action) =>
    db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1").get(guildId, action);

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("📣 Comunidad y sugerencias", () => {
    test("la portada enseña las filas con su acción y conserva todos los ids de siempre", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "avisos.cumple_channel_id": "111111111111111111",
            "bienvenida.canal_id": "222222222222222222",
            "bienvenida.texto": "Hola {usuario}, ya somos {miembros}",
            "sugerencias.canal_id": "333333333333333333",
            "tickets.canal_id": "444444444444444444",
        });
        for (let i = 0; i < 3; i++) sugerencias.crear({ guildId: g, userId: persona(), texto: `Idea para revisar ${i}` });
        const p = await pulsar("paneladmin_com_home", { guildId: g });
        expect(texto(p)).toContain("Cumpleaños");
        expect(texto(p)).toContain("Bienvenida");
        expect(texto(p)).toContain("Hola {usuario}, ya somos {miembros}");
        expect(texto(p)).toContain("Pendientes: **3**");
        expect(texto(p)).toContain("<#444444444444444444>");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_com_cumple",
                "paneladmin_com_bienvenida",
                "paneladmin_com_buzon",
                "paneladmin_com_revisar",
                "paneladmin_tic_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
    });

    test("sin pendientes avisa y deshabilita revisar; con 25 largas se paginan y todas tienen su botón", async () => {
        const vacio = nuevoServidor();
        const p0 = await pulsar("paneladmin_com_home", { guildId: vacio });
        expect(botones(p0).find((b) => b.custom_id === "paneladmin_com_revisar").disabled).toBe(true);
        const r0 = await pulsar("paneladmin_com_revisar", { guildId: vacio });
        expect(texto(r0)).toContain("No queda ninguna pendiente.");
        expect(botones(r0).some((b) => b.custom_id.startsWith("paneladmin_com_sug_ver_"))).toBe(false);

        const g = nuevoServidor();
        const creadas = [];
        for (let i = 0; i < 25; i++) {
            const r = sugerencias.crear({ guildId: g, userId: persona(), texto: `Larga ${String(i).padStart(2, "0")} ` + "s".repeat(900) });
            expect(r.ok).toBe(true);
            creadas.push(r.sugerencia.id);
        }
        const vistas = await recorrer("paneladmin_com_revisar", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const id of creadas) expect(todo).toContain(`**#${id}**`);
        const acciones = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_com_sug_ver_")),
        );
        expect(new Set(acciones).size).toBe(25);
        const fuera = await pulsar("paneladmin_com_revisar_p_99", { guildId: g });
        expect(texto(fuera)).toContain(`Página ${vistas.length}/${vistas.length}`);
    });

    test("el detalle muestra el texto entero y el selector heredado sigue abriéndolo con los ids de siempre", async () => {
        const g = nuevoServidor();
        const textoLargo = "INICIO " + "palabra ".repeat(120) + " FIN";
        const s = sugerencias.crear({ guildId: g, userId: persona(), texto: textoLargo.slice(0, 1000) }).sugerencia;
        const lista = await pulsar("paneladmin_com_revisar", { guildId: g });
        const detalle = await pulsar(`paneladmin_com_sug_ver_${s.id}`, { guildId: g });
        expect(detalle).toBeDefined();
        expect(texto(detalle)).toContain("INICIO");
        expect(texto(detalle)).toContain("FIN");
        expect(texto(lista)).toContain(`**#${s.id}**`);

        const sel = await seleccionar("paneladmin_com_sug_sel", [String(s.id)], { guildId: g });
        expect(ids(sel)).toEqual(
            expect.arrayContaining([
                `paneladmin_com_sug_aceptada_${s.id}`,
                `paneladmin_com_sug_descartada_${s.id}`,
                "paneladmin_com_revisar",
            ]),
        );
        expect(texto(sel)).toContain("FIN");
    });

    test("aceptar desde el detalle audita, avisa por DM, repinta el mensaje público igual que antes y vuelve a su página", async () => {
        const g = nuevoServidor();
        const creadas = [];
        for (let i = 0; i < 7; i++) {
            const r = sugerencias.crear({ guildId: g, userId: persona(), texto: `Sugerencia ${i} para decidir` });
            creadas.push(r.sugerencia);
        }
        const elegida = creadas[6];
        sugerencias.guardarMensaje(elegida.id, "canal-sug", "msg-sug");
        const editados = [];
        const dms = [];
        const client = {
            users: { fetch: async () => ({ send: async (t) => dms.push(t) }) },
            channels: { fetch: async () => ({ messages: { edit: async (m, payload) => editados.push({ m, payload }) } }) },
        };
        await pulsar(`paneladmin_com_sug_ver_${elegida.id}`, { guildId: g, client });
        const abrirModal = interaccion({ customId: `paneladmin_com_sug_aceptada_${elegida.id}`, guildId: g, client });
        await paneladmin.handleButton(abrirModal.client, abrirModal);
        expect(ultimo(abrirModal.showModal).toJSON().custom_id).toBe(`paneladmin_com_sugmodal_aceptada_${elegida.id}`);
        const modal = interaccion({ customId: `paneladmin_com_sugmodal_aceptada_${elegida.id}`, guildId: g, client });
        modal.fields = campos({ motivo: "Buena idea" });
        await paneladmin.handleModal(modal.client, modal);
        const vuelta = respuestaDe(modal);
        comprobarV2(vuelta, "sugerencia aceptada");
        expect(sugerencias.obtener(elegida.id)).toMatchObject({ estado: "aceptada", motivo: "Buena idea" });
        expect(dms).toHaveLength(1);
        expect(editados).toHaveLength(1);
        expect(editados[0].payload.embeds[0].toJSON().title).toBe(`💡 Sugerencia #${elegida.id}`);
        expect(editados[0].payload.components[0].toJSON().components.every((b) => b.disabled)).toBe(true);
        expect(texto(vuelta)).toContain("avisada por DM");
        expect(texto(vuelta)).toContain("Página 2/2");
        expect(auditoria(g, "sugerencia.aceptar")).toBe(1);
        expect(JSON.parse(ultimaAuditoria(g, "sugerencia.aceptar").details)).toMatchObject({
            id: elegida.id,
            autor: elegida.userId,
            motivo: "Buena idea",
        });
    });

    test("si el repintado o el DM fallan, se comporta como hoy: resuelve, audita y avisa sin DM", async () => {
        const g = nuevoServidor();
        const s = sugerencias.crear({ guildId: g, userId: persona(), texto: "Idea con Discord caído" }).sugerencia;
        sugerencias.guardarMensaje(s.id, "canal-sug", "msg-sug");
        const client = {
            users: { fetch: async () => Promise.reject(new Error("DM caído")) },
            channels: { fetch: async () => Promise.reject(new Error("sin permisos")) },
        };
        const i = interaccion({ customId: `paneladmin_com_sugmodal_descartada_${s.id}`, guildId: g, client });
        i.fields = campos({});
        await paneladmin.handleModal(i.client, i);
        const p = respuestaDe(i);
        comprobarV2(p, "sugerencia con Discord caído");
        expect(sugerencias.obtener(s.id).estado).toBe("descartada");
        expect(texto(p)).toContain("sin DM: lo tiene cerrado o apagado");
        expect(auditoria(g, "sugerencia.descartar")).toBe(1);
    });

    test("una sugerencia ya resuelta no se cambia desde un panel viejo, desde el detalle ni al repetir el formulario", async () => {
        const g = nuevoServidor();
        const s = sugerencias.crear({ guildId: g, userId: persona(), texto: "Ya resuelta antes de pulsar" }).sugerencia;
        sugerencias.resolver(s.id, "descartada", ADMIN, "Repetida");
        const viejo = await pulsar(`paneladmin_com_sug_aceptada_${s.id}`, { guildId: g });
        expect(texto(viejo)).toContain("Esa sugerencia ya está resuelta.");
        expect(texto(viejo)).toContain("No queda ninguna pendiente.");
        const ver = await pulsar(`paneladmin_com_sug_ver_${s.id}`, { guildId: g });
        expect(texto(ver)).toContain("Esa sugerencia ya está resuelta.");
        const sel = await seleccionar("paneladmin_com_sug_sel", [String(s.id)], { guildId: g });
        expect(texto(sel)).toContain("Esa sugerencia ya está resuelta.");
        const modal = interaccion({ customId: `paneladmin_com_sugmodal_aceptada_${s.id}`, guildId: g });
        modal.fields = campos({});
        await paneladmin.handleModal(modal.client, modal);
        const p = respuestaDe(modal);
        expect(texto(p)).toContain("ya está descartada");
        expect(sugerencias.obtener(s.id).estado).toBe("descartada");
        expect(auditoria(g, "sugerencia.aceptar")).toBe(0);
        expect(auditoria(g, "sugerencia.descartar")).toBe(0);
    });

    test("los canales de cumpleaños, bienvenida y buzón se guardan y el panel V2 muestra el aviso", async () => {
        const g = nuevoServidor();
        const p = await formulario("paneladmin_com_cumple_modal", { canal: "555555555555555555" }, { guildId: g });
        expect(texto(p)).toContain("Las felicitaciones saldrán en <#555555555555555555>");
        expect(guildSettings.getSettings(g).avisos.cumple_channel_id).toBe("555555555555555555");
        expect(auditoria(g, "comunidad.cumple")).toBe(1);
        const bien = await formulario(
            "paneladmin_com_bienvenida_modal",
            { canal: "666666666666666666", texto: "  Hola {usuario}  " },
            { guildId: g },
        );
        expect(texto(bien)).toContain("<#666666666666666666>");
        expect(texto(bien)).toContain("Hola {usuario}");
        const buzon = await formulario("paneladmin_com_buzon_modal", { canal: "" }, { guildId: g });
        expect(texto(buzon)).toContain("El buzón queda sin canal");
    });
});

describe("🎫 Tickets", () => {
    test("sin configurar avisa de lo que falta y no deja publicar; pulsar publicar tampoco publica", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_tic_home", { guildId: g });
        expect(texto(p)).toContain("Falta el canal de tickets, el rol de staff, el canal de transcripciones");
        expect(texto(p)).toContain("General");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_tic_publicar").disabled).toBe(true);
        expect(ids(p)).toEqual(
            expect.arrayContaining(["paneladmin_tic_cfg", "paneladmin_tic_cat", "paneladmin_com_home", "paneladmin_cfg_home"]),
        );
        const otra = await pulsar("paneladmin_tic_publicar", { guildId: g });
        expect(texto(otra)).toContain("Falta el canal de tickets");
    });

    test("publica el panel público igual que antes y vuelve a la pantalla con el enlace", async () => {
        const g = nuevoServidor();
        const canal = {
            id: "c-tickets",
            type: ChannelType.GuildText,
            permissionsFor: () => ({ has: () => true }),
            send: jest.fn(async () => ({ id: "msg-panel" })),
        };
        const guild = {
            ...servidor(g),
            members: { me: { id: "bot" } },
            channels: { cache: new Map([[canal.id, canal]]), fetch: async () => null },
            roles: { cache: new Map([["r-staff", { id: "r-staff", mentionable: true, members: new Map() }]]) },
        };
        guildSettings.setManySettings(g, {
            "tickets.canal_id": "c-tickets",
            "tickets.rol_staff": "r-staff",
            "tickets.canal_logs": "c-logs",
            "tickets.categorias": "General\nDuda",
        });
        const p = await pulsar("paneladmin_tic_publicar", { guildId: g, guild });
        expect(texto(p)).toContain(`https://discord.com/channels/${g}/c-tickets/msg-panel`);
        const publico = ultimo(canal.send);
        expect(publico.embeds[0].toJSON().title).toBe("🎫 Soporte");
        expect(ids(publico)).toEqual(["ticket_abrir"]);
        expect(auditoria(g, "tickets.publicar")).toBe(1);
    });

    test("las categorías largas se ven enteras y 12 tickets abiertos se paginan en filas sin perder ninguno", async () => {
        const g = nuevoServidor();
        const largas = Array.from({ length: 10 }, (_, i) => `Categoría ${i} ` + "x".repeat(25)).map((c) => c.slice(0, 40));
        guildSettings.setManySettings(g, {
            "tickets.categorias": largas.join("\n"),
            "tickets.canal_id": "c",
            "tickets.rol_staff": "r",
            "tickets.canal_logs": "l",
        });
        const ahora = Date.now();
        for (let i = 0; i < 12; i++) {
            expect(
                tickets.abrir({
                    guildId: g,
                    autorId: `autor-${String(i).padStart(2, "0")}`,
                    categoria: largas[0],
                    asunto: "Necesito ayuda con algo",
                    ahora: ahora + i,
                }).ok,
            ).toBe(true);
        }
        const vistas = await recorrer("paneladmin_tic_home", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const c of largas) expect(todo).toContain(c);
        for (let i = 0; i < 12; i++) expect(todo).toContain(`autor-${String(i).padStart(2, "0")}`);
    });
});

describe("🎭 Autoroles", () => {
    test("sin roles avisa y deshabilita quitar; con 12 roles se paginan y cada uno tiene su Quitar", async () => {
        const vacio = nuevoServidor();
        const p0 = await pulsar("paneladmin_cfg_autoroles", { guildId: vacio });
        expect(texto(p0)).toContain("Ninguno todavía.");
        expect(botones(p0).find((b) => b.custom_id === "paneladmin_cfg_autoroles_remove").disabled).toBe(true);
        expect(botones(p0).find((b) => b.custom_id === "paneladmin_cfg_autoroles_add").disabled).toBe(false);

        const g = nuevoServidor();
        for (let i = 0; i < 12; i++) {
            autoroles.guardar(g, [
                ...autoroles.lista(g),
                {
                    roleId: `role-${String(i).padStart(2, "0")}`,
                    etiqueta: `Rol ${i} ` + "x".repeat(60),
                    emoji: "🔴",
                    grupo: i % 2 ? "colores" : "",
                },
            ]);
        }
        const vistas = await recorrer("paneladmin_cfg_autoroles", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (let i = 0; i < 12; i++) expect(todo).toContain(`role-${String(i).padStart(2, "0")}`);
        const quitar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cfg_autoroles_quitar_")),
        );
        expect(new Set(quitar).size).toBe(12);
    });

    test("quitar desde la fila pide confirmación, cancelar vuelve a la misma página y confirmar borra auditando una vez", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 7; i++) {
            autoroles.guardar(g, [...autoroles.lista(g), { roleId: `role-${i}`, etiqueta: `Rol ${i}`, emoji: "", grupo: "" }]);
        }
        const lista = await pulsar("paneladmin_cfg_autoroles_p_1", { guildId: g });
        expect(texto(lista)).toContain("Página 2/2");
        expect(texto(lista)).toContain("role-5");
        const peticion = await pulsar("paneladmin_cfg_autoroles_quitar_role-6", { guildId: g });
        expect(texto(peticion)).toContain("¿Quitar autorol?");
        expect(texto(peticion)).toContain("Rol 6");
        expect(autoroles.lista(g)).toHaveLength(7);
        expect(auditoria(g, "settings.autoroles.update")).toBe(0);

        const cancelId = ids(peticion).find((id) => id.startsWith("paneladmin_cfg_autoroles_quitarno_"));
        const cancelado = await pulsar(cancelId, { guildId: g });
        expect(texto(cancelado)).toContain("No se ha quitado nada");
        expect(texto(cancelado)).toContain("Página 2/2");
        expect(autoroles.lista(g)).toHaveLength(7);
        expect(auditoria(g, "settings.autoroles.update")).toBe(0);

        const otra = await pulsar("paneladmin_cfg_autoroles_quitar_role-6", { guildId: g });
        const confirmId = ids(otra).find((id) => id.startsWith("paneladmin_cfg_autoroles_quitarok_"));
        const borrado = await pulsar(confirmId, { guildId: g });
        expect(texto(borrado)).toContain("Rol quitado");
        expect(texto(borrado)).toContain("Página 2/2");
        expect(autoroles.lista(g)).toHaveLength(6);
        expect(auditoria(g, "settings.autoroles.update")).toBe(1);

        const repetido = await pulsar(confirmId, { guildId: g });
        expect(texto(repetido)).toContain("no está en el menú");
        expect(auditoria(g, "settings.autoroles.update")).toBe(1);
    });

    test("el formulario de quitar de siempre también pide confirmación y el alta vuelve con aviso", async () => {
        const g = nuevoServidor();
        const rol = { id: "111111111111111111", name: "Rojo", position: 1, managed: false };
        const sinRoles = interaccion({ customId: "paneladmin_cfg_autoroles_remove", guildId: g });
        await paneladmin.handleButton(sinRoles.client, sinRoles);
        expect(ultimo(sinRoles.reply).content).toContain("No hay roles en el menú");
        autoroles.guardar(g, [{ roleId: rol.id, etiqueta: "Rojo", emoji: "", grupo: "" }]);
        const confirmar = await formulario("paneladmin_cfg_autoroles_remove_modal", { rol: rol.id }, { guildId: g });
        expect(texto(confirmar)).toContain("¿Quitar autorol?");
        expect(autoroles.lista(g)).toHaveLength(1);
        const okId = ids(confirmar).find((id) => id.startsWith("paneladmin_cfg_autoroles_quitarok_"));
        const quitado = await pulsar(okId, { guildId: g });
        expect(texto(quitado)).toContain("Rol quitado");
        expect(autoroles.lista(g)).toHaveLength(0);

        const alto = { id: "222222222222222222", name: "Alto", position: 10, managed: false };
        const guildAlto = servidor(g, {
            roles: { cache: new Map([[alto.id, alto]]), fetch: async () => alto },
            members: {
                me: { id: "bot", permissions: { has: () => true }, roles: { highest: { position: 100 } } },
                cache: new Map(),
                fetch: async () => null,
            },
        });
        const added = await formulario(
            "paneladmin_cfg_autoroles_add_modal",
            { rol: alto.id, etiqueta: "Alto", emoji: "⭐", grupo: "grupos" },
            { guildId: g, guild: guildAlto },
        );
        expect(texto(added)).toContain("añadido al menú de autoroles");
        expect(autoroles.lista(g)).toHaveLength(1);
    });
});

describe("🎁 Sorteos", () => {
    const crear = (g, extra = {}) =>
        sorteos.crear({
            guildId: g,
            channelId: "canal-sorteos",
            premioTipo: "dinero",
            premioValor: 100,
            premioNombre: "100",
            ganadores: 1,
            horas: 24,
            creadorId: ADMIN,
            ...extra,
        }).sorteo;

    test("21 sorteos activos se paginan y cada uno tiene su botón de cancelar", async () => {
        const g = nuevoServidor();
        const idsSorteos = [];
        for (let i = 0; i < 21; i++) idsSorteos.push(crear(g, { premioValor: 100 + i }).id);
        const vistas = await recorrer("paneladmin_cfg_sorteos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const id of idsSorteos) expect(todo).toContain(`**#${id}**`);
        const cancelar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cfg_sorteos_cancel_")),
        );
        expect(new Set(cancelar).size).toBe(21);
        for (const id of idsSorteos) expect(cancelar).toContain(`paneladmin_cfg_sorteos_cancel_${id}`);
    });

    test("cancelar pide confirmación, cancelar vuelve a su página sin tocar nada y confirmar cancela, repinta y vuelve", async () => {
        const g = nuevoServidor();
        const creados = [];
        for (let i = 0; i < 7; i++) {
            const s = crear(g);
            sorteos.guardarMensaje(s.id, `msg-${s.id}`);
            creados.push(s);
        }
        const objetivo = creados[6];
        const editados = [];
        const client = {
            channels: {
                fetch: async () => ({ messages: { fetch: async () => ({ edit: async (p) => editados.push(p) }) } }),
            },
        };
        const peticion = await pulsar(`paneladmin_cfg_sorteos_cancel_${objetivo.id}`, { guildId: g, client });
        expect(texto(peticion)).toContain("¿Cancelar sorteo?");
        expect(texto(peticion)).toContain("100 🪙");
        expect(botones(peticion).map((b) => b.label)).toEqual(expect.arrayContaining(["🛑 Sí, cancelar", "↩️ No, dejarlo"]));
        expect(sorteos.porId(objetivo.id).estado).toBe("activo");
        expect(auditoria(g, "sorteos.cancelar")).toBe(0);

        const noId = ids(peticion).find((id) => id.startsWith("paneladmin_cfg_sorteos_cancelno_"));
        const cancelado = await pulsar(noId, { guildId: g, client });
        expect(texto(cancelado)).toContain("No se ha cancelado nada");
        expect(texto(cancelado)).toContain("Página 2/2");
        expect(sorteos.porId(objetivo.id).estado).toBe("activo");
        expect(auditoria(g, "sorteos.cancelar")).toBe(0);

        const otra = await pulsar(`paneladmin_cfg_sorteos_cancel_${objetivo.id}`, { guildId: g, client });
        const siId = ids(otra).find((id) => id.startsWith("paneladmin_cfg_sorteos_cancelok_"));
        const hecho = await pulsar(siId, { guildId: g, client });
        expect(sorteos.porId(objetivo.id).estado).toBe("cancelado");
        expect(texto(hecho)).toContain(`Sorteo #${objetivo.id} cancelado`);
        expect(texto(hecho)).toContain("Página 2/2");
        expect(auditoria(g, "sorteos.cancelar")).toBe(1);
        expect(editados).toHaveLength(1);
        expect(editados[0].embeds[0].toJSON().description).toContain("🛑 Cancelado por un admin.");

        const repetido = await pulsar(siId, { guildId: g, client });
        expect(texto(repetido)).toContain("ya no está activo");
        expect(auditoria(g, "sorteos.cancelar")).toBe(1);
    });

    test("un sorteo cuyo canal se borró se cancela igualmente, y uno ya terminado o cancelado al confirmar avisa sin auditar", async () => {
        const g = nuevoServidor();
        const huerfano = crear(g);
        const client = { channels: { fetch: async () => null } };
        const peticion = await pulsar(`paneladmin_cfg_sorteos_cancel_${huerfano.id}`, { guildId: g, client });
        const siId = ids(peticion).find((id) => id.startsWith("paneladmin_cfg_sorteos_cancelok_"));
        const hecho = await pulsar(siId, { guildId: g, client });
        expect(sorteos.porId(huerfano.id).estado).toBe("cancelado");
        expect(texto(hecho)).toContain("cancelado");
        expect(auditoria(g, "sorteos.cancelar")).toBe(1);

        const terminado = crear(g);
        sorteos.cancelar(terminado.id);
        await pulsar(`paneladmin_cfg_sorteos_cancel_${terminado.id}`, { guildId: g, client });
        expect(auditoria(g, "sorteos.cancelar")).toBe(1);
        const yaViejo = await pulsar(`paneladmin_cfg_sorteos_cancel_${terminado.id}`, { guildId: g, client });
        expect(texto(yaViejo)).toContain("ya no está activo");
        expect(auditoria(g, "sorteos.cancelar")).toBe(1);
    });

    test("el mensaje público del sorteo activo sigue siendo el de siempre con su botón de entrar", () => {
        const g = nuevoServidor();
        const s = crear(g);
        const { buildSorteo } = require("../src/paneles/sorteo");
        const publico = buildSorteo(s, { participantes: 2 });
        expect(publico.embeds[0].toJSON().title).toBe("🎁 Sorteo: 100");
        expect(ids(publico)).toEqual([`sorteo_entrar_${s.id}`]);
    });
});

describe("permisos, panel viejo y cabeceras", () => {
    test("sin permiso de admin no abre ni ejecuta ninguna de las cuatro pantallas", async () => {
        const g = nuevoServidor();
        const s = crearSorteo(g);
        for (const id of [
            "paneladmin_com_home",
            "paneladmin_com_revisar",
            `paneladmin_com_sug_ver_1`,
            "paneladmin_tic_home",
            "paneladmin_tic_publicar",
            "paneladmin_cfg_autoroles",
            `paneladmin_cfg_autoroles_quitar_r1`,
            "paneladmin_cfg_sorteos",
            `paneladmin_cfg_sorteos_cancel_${s.id}`,
        ]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        expect(sorteos.porId(s.id).estado).toBe("activo");
        expect(auditoria(g, "sorteos.cancelar")).toBe(0);
    });

    test("un mensaje del panel abierto antes del cambio cae a V2 privado si Discord no deja editarlo", async () => {
        const g = nuevoServidor();
        const i = interaccion({
            customId: "paneladmin_com_revisar",
            guildId: g,
            deferUpdate: undefined,
            deferReply: undefined,
            editReply: undefined,
            update: async () => {
                throw new Error("No se puede editar");
            },
        });
        await paneladmin.handleButton(i.client, i);
        const p = ultimo(i.reply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("No queda ninguna pendiente.");
    });

    test("las cabeceras dibujadas de las cuatro pantallas llevan su subtítulo entero", async () => {
        const vistos = [];
        dibujoAdmin.renderizarCabecera.mockImplementation(async (datos) => {
            vistos.push(datos);
            return Buffer.from("png-falso");
        });
        const g = nuevoServidor();
        const s = crearSorteo(g);
        for (const id of [
            "paneladmin_com_home",
            `paneladmin_com_sug_ver_${s.id}`,
            "paneladmin_tic_home",
            "paneladmin_cfg_autoroles",
            "paneladmin_cfg_sorteos",
        ]) {
            await pulsar(id, { guildId: g });
        }
        expect(vistos).toHaveLength(5);
        for (const datos of vistos) expect(datos.detalle).not.toContain("…");
        expect(vistos.map((v) => v.detalle)).toEqual([
            "Cumpleaños, bienvenida, buzón y tickets",
            "Léela entera y decide",
            "Hilos privados, categorías y panel público",
            "Roles del menú de /autoroles",
            "Sorteos activos, premios y requisitos",
        ]);
    });
});

function crearSorteo(g) {
    return sorteos.crear({
        guildId: g,
        channelId: "canal-sorteos",
        premioTipo: "dinero",
        premioValor: 100,
        premioNombre: "100",
        ganadores: 1,
        horas: 24,
        creadorId: ADMIN,
    }).sorteo;
}
