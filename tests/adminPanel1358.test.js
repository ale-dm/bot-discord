// ⚠️⏳📅🗳️ Panel admin (#1358): moderación, roles temporales, calendario y elecciones en Components V2 por filas, con
// acción por elemento, confirmaciones con vuelta y paginación sin recortes; conserva ids, permisos, reglas y auditoría.
// Límites reales de V2 (40 componentes y 4.000 caracteres contando etiquetas) con los peores casos y datos antiguos.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const moderacion = require("../src/systems/moderacion");
const rolesTemporales = require("../src/systems/rolesTemporales");
const calendario = require("../src/systems/calendario");
const { ajustes: ajustesElecciones, repo } = require("../src/systems/elecciones");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1358-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

function servidor(guildId, extra = {}) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async (id) => ({ id, roles: { cache: { has: () => false } } }) },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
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
        getRadioGroup: (id) => valores[id] ?? "",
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
            channels: { fetch: async () => null },
        },
        message: { id: "msg-1358", flags: FLAG_V2, attachments: [], components: [] },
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

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];
const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);

function comprobarV2(payload, nombre = "") {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & EPHEMERAL }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content ?? null }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds ?? [] }).toEqual({ nombre, embeds: [] });
    if (payload.attachments !== undefined) expect({ nombre, adjuntos: payload.attachments }).toEqual({ nombre, adjuntos: [] });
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
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    comprobarV2(payload, customId);
    return payload;
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    comprobarV2(payload, customId);
    return payload;
}

async function seleccionar(customId, valores, extra = {}) {
    const i = interaccion({ customId, values: valores, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    comprobarV2(payload, customId);
    return payload;
}

const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
const textoDe = (vistas) => vistas.map(texto).join("\n");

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

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("⚠️ Moderación por filas", () => {
    test("sin strikes avisa y no tiene filas de personas; con varias personas se paginan y cada una tiene Ver ▸", async () => {
        const g = nuevoServidor();
        const vacio = await pulsar("paneladmin_mod_home", { guildId: g });
        expect(texto(vacio)).toContain("Nadie tiene strikes vigentes.");
        expect(texto(vacio)).toContain("**3** → ⚠️ Aviso serio");
        expect(ids(vacio)).toEqual(
            expect.arrayContaining([
                "paneladmin_mod_consultar",
                "paneladmin_mod_ajustes",
                "paneladmin_mod_staff",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(vacio).some((b) => b.custom_id.startsWith("paneladmin_mod_ver_"))).toBe(false);

        const ahora = Date.now();
        const personas = Array.from({ length: 6 }, (_, i) => `50000000000000000${i}`);
        for (const [i, userId] of personas.entries()) {
            expect(moderacion.avisar({ guildId: g, userId, staffId: "staff", motivo: `Motivo ${i}` }, ahora).ok).toBe(true);
        }
        const vistas = await recorrer("paneladmin_mod_home", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        expect(textoDe(vistas)).toContain("Página 1/2");
        const ver = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_mod_ver_")),
        );
        expect(new Set(ver).size).toBe(6);
        for (const userId of personas) expect(ver).toContain(`paneladmin_mod_ver_${userId}`);
    });

    test("el historial pagina con select para retirar; retirar o limpiar dos veces seguidas no duplica auditoría", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        const strikes = [];
        for (let i = 0; i < 6; i++) {
            const r = moderacion.avisar({ guildId: g, userId: "ana", staffId: "staff", motivo: `Strike ${i}` }, ahora);
            expect(r.ok).toBe(true);
            strikes.push(r.id);
        }
        const vistas = await recorrer("paneladmin_mod_ver_ana", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const id of strikes) expect(todo).toContain(`**#${id}**`);
        const opciones = vistas.flatMap((p) =>
            selects(p)
                .filter((s) => s.custom_id === "paneladmin_mod_retirar_ana")
                .flatMap((s) => s.options.map((o) => Number(o.value))),
        );
        expect(new Set(opciones).size).toBe(6);

        await seleccionar("paneladmin_mod_retirar_ana", [String(strikes[0])], { guildId: g });
        expect(db.prepare("SELECT estado FROM strikes WHERE id = ?").get(strikes[0]).estado).toBe("retirado");
        expect(auditoria(g, "moderacion.retirar")).toBe(1);
        const repetido = await seleccionar("paneladmin_mod_retirar_ana", [String(strikes[0])], { guildId: g });
        expect(texto(repetido)).toContain("ya estaba retirado");
        expect(auditoria(g, "moderacion.retirar")).toBe(1);

        const confirmar = await pulsar("paneladmin_mod_limpiar_ana", { guildId: g });
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining(["paneladmin_mod_limpiarsi_ana", "paneladmin_mod_ver_ana", "paneladmin_mod_home"]),
        );
        const cancelada = await pulsar("paneladmin_mod_ver_ana", { guildId: g });
        expect(texto(cancelada)).toContain("Strikes de <@ana>");
        expect(moderacion.vigentes(g, "ana", ahora + 1)).toBe(5);

        const resultado = await pulsar("paneladmin_mod_limpiarsi_ana", { guildId: g });
        expect(texto(resultado)).toContain("Retirados 5 strikes");
        expect(auditoria(g, "moderacion.limpiar")).toBe(1);
        const otraVez = await pulsar("paneladmin_mod_limpiarsi_ana", { guildId: g });
        expect(texto(otraVez)).toContain("No quedaba ninguno");
        expect(auditoria(g, "moderacion.limpiar")).toBe(1);

        const fuera = await pulsar("paneladmin_mod_p_ana_99", { guildId: g });
        expect(texto(fuera)).toContain(`**#${strikes[0]}**`);
    });

    test("con 30 motivos largos el historial se pagina sin pasar de 40 componentes ni 4.000 caracteres", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        for (let i = 0; i < 30; i++) {
            const motivo = (`Motivo ${String(i).padStart(2, "0")} ` + "m".repeat(300)).slice(0, 300);
            expect(moderacion.avisar({ guildId: g, userId: "ana", staffId: "staff", motivo }, ahora).ok).toBe(true);
        }
        const vistas = await recorrer("paneladmin_mod_ver_ana", { guildId: g });
        expect(vistas.length).toBeGreaterThan(3);
        const todo = textoDe(vistas);
        for (let i = 0; i < 30; i++) expect(todo).toContain(`Motivo ${String(i).padStart(2, "0")}`);
        const motivos = vistas.flatMap((p) => selects(p).flatMap((s) => s.options.map((o) => o.value)));
        expect(new Set(motivos).size).toBe(30);
    });

    test("sin permiso de admin no abre ni ejecuta nada de las cuatro secciones", async () => {
        for (const customId of ["paneladmin_mod_home", "paneladmin_rtemp_home", "paneladmin_cal_home", "paneladmin_elec_home"]) {
            const i = interaccion({ customId, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.update).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
    });
});

describe("⏳ Roles temporales por filas", () => {
    function servidorConRol(guildId) {
        const guild = servidor(guildId);
        guild.roles.cache.set("rol-vip", { id: "rol-vip", name: "Rol VIP", position: 5, managed: false });
        return guild;
    }

    test("30 activos se paginan con Ver ▸; detalle, renovar y quitar con confirmación y vuelta", async () => {
        const g = nuevoServidor();
        const guild = servidorConRol(g);
        guild.roles.cache.set("rol0", { id: "rol0", name: "Rol 0", position: 5, managed: false });
        const asignaciones = [];
        for (let i = 0; i < 30; i++) {
            const r = rolesTemporales.registrar({ guildId: g, userId: `u${i}`, roleId: `rol${i}`, porId: ADMIN, dias: 7 });
            expect(r.ok).toBe(true);
            asignaciones.push(r.id);
        }
        const vistas = await recorrer("paneladmin_rtemp_home", { guildId: g, guild });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        expect(todo).toContain("<@u0>");
        expect(todo).toContain("<@u29>");
        const ver = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_rtemp_ver_")),
        );
        expect(new Set(ver).size).toBe(30);

        const detalle = await pulsar(`paneladmin_rtemp_ver_${asignaciones[0]}`, { guildId: g, guild });
        expect(texto(detalle)).toContain("**Rol:** <@&rol0>");
        expect(texto(detalle)).toContain("**Aviso por DM:** sí");
        expect(ids(detalle)).toEqual(
            expect.arrayContaining([
                `paneladmin_rtemp_renovar_${asignaciones[0]}`,
                `paneladmin_rtemp_quitar_${asignaciones[0]}`,
                "paneladmin_rtemp_home",
                "paneladmin_cfg_home",
            ]),
        );

        const confirmar = await pulsar(`paneladmin_rtemp_quitar_${asignaciones[0]}`, { guildId: g, guild });
        expect(texto(confirmar)).toContain("No se puede deshacer");
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining([
                `paneladmin_rtemp_quitarsi_${asignaciones[0]}`,
                `paneladmin_rtemp_ver_${asignaciones[0]}`,
                "paneladmin_rtemp_home",
            ]),
        );
        const cancelada = await pulsar(`paneladmin_rtemp_ver_${asignaciones[0]}`, { guildId: g, guild });
        expect(ids(cancelada)).toContain(`paneladmin_rtemp_quitar_${asignaciones[0]}`);
        expect(rolesTemporales.get(asignaciones[0]).estado).toBe("activo");

        const resultado = await pulsar(`paneladmin_rtemp_quitarsi_${asignaciones[0]}`, { guildId: g, guild });
        expect(texto(resultado)).toContain("Quitado");
        expect(ids(resultado)).toEqual(["paneladmin_rtemp_home"]);
        expect(rolesTemporales.get(asignaciones[0]).estado).toBe("quitado");
        expect(auditoria(g, "roles.temporal_quitar")).toBe(1);
        const otraVez = await pulsar(`paneladmin_rtemp_quitarsi_${asignaciones[0]}`, { guildId: g, guild });
        expect(texto(otraVez)).toContain("ya no está activo");
        expect(auditoria(g, "roles.temporal_quitar")).toBe(1);

        const sel = await seleccionar("paneladmin_rtemp_sel", [String(asignaciones[1])], { guildId: g, guild });
        expect(ids(sel)).toEqual(
            expect.arrayContaining([`paneladmin_rtemp_renovar_${asignaciones[1]}`, `paneladmin_rtemp_quitar_${asignaciones[1]}`]),
        );
    });

    test("un rol borrado del servidor y un id inexistente no rompen la lista ni el detalle", async () => {
        const g = nuevoServidor();
        const guild = servidor(g);
        const r = rolesTemporales.registrar({ guildId: g, userId: "ana", roleId: "rol-borrado", porId: ADMIN, dias: 7 });
        const home = await pulsar("paneladmin_rtemp_home", { guildId: g, guild });
        expect(texto(home)).toContain("rol rol-borrado");
        expect(ids(home)).toContain(`paneladmin_rtemp_ver_${r.id}`);
        const noExiste = await pulsar("paneladmin_rtemp_ver_999999", { guildId: g, guild });
        expect(texto(noExiste)).toContain("ya no está activo");
        expect(ids(noExiste)).toEqual(["paneladmin_rtemp_home"]);
    });

    test("con nombres largos y 20 activos se pagina sin pasar de los límites de V2", async () => {
        const g = nuevoServidor();
        const guild = servidor(g);
        for (let i = 0; i < 20; i++) {
            const roleId = `rol-largo-${i}`;
            guild.roles.cache.set(roleId, { id: roleId, name: `Rol ${i} ` + "r".repeat(90), position: 5 });
            guild.members.cache.set(`u${i}`, { displayName: `Persona ${i} ` + "p".repeat(80) });
            rolesTemporales.registrar({ guildId: g, userId: `u${i}`, roleId, porId: ADMIN, dias: 7 });
        }
        const vistas = await recorrer("paneladmin_rtemp_home", { guildId: g, guild });
        expect(vistas.length).toBeGreaterThan(1);
        expect(textoDe(vistas)).toContain("Persona 0 ");
        expect(textoDe(vistas)).toContain("Persona 19 ");
        const ver = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_rtemp_ver_")),
        );
        expect(new Set(ver).size).toBe(20);
    });
});

describe("📅 Calendario por filas", () => {
    const insertarRoto = (guildId, titulo, inicio) =>
        db
            .prepare("INSERT INTO calendario_eventos (guildId, titulo, inicio, creadoPor, creado) VALUES (?, ?, ?, 'admin', 1)")
            .run(guildId, titulo, inicio);

    test("sin eventos avisa; 30 eventos largos se paginan y cada uno tiene su botón de borrar", async () => {
        const g = nuevoServidor();
        const vacio = await pulsar("paneladmin_cal_home", { guildId: g });
        expect(texto(vacio)).toContain("Ninguno.");
        expect(texto(vacio)).toContain("Recordatorios: Apagados");
        expect(ids(vacio)).toEqual(
            expect.arrayContaining([
                "paneladmin_cal_ajustes",
                "paneladmin_cal_nuevo",
                "paneladmin_cal_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );

        const idsEventos = [];
        for (let i = 0; i < 30; i++) {
            const r = calendario.crearManual(
                {
                    guildId: g,
                    titulo: (`Evento ${String(i).padStart(2, "0")} ` + "t".repeat(100)).slice(0, calendario.TITULO_MAX),
                    fecha: "31/12/2099 22:00",
                    porId: ADMIN,
                },
                Date.parse("2026-01-01T00:00:00.000Z"),
            );
            expect(r.ok).toBe(true);
            idsEventos.push(r.id);
        }
        const vistas = await recorrer("paneladmin_cal_home", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const id of idsEventos) expect(todo).toContain(`**#${id}**`);
        const borrar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cal_borrar_")),
        );
        expect(new Set(borrar).size).toBe(30);
    });

    test("un evento con fecha no válida se ve y se puede borrar sin romper; pulsar dos veces no audita de más", async () => {
        const g = nuevoServidor();
        insertarRoto(g, "Evento sin fecha", "no-es-fecha");
        insertarRoto(g, "Evento fuera de rango", "999999999999999999999");
        const home = await pulsar("paneladmin_cal_home", { guildId: g });
        expect(texto(home)).toContain("Evento sin fecha");
        expect(texto(home)).toContain("Evento fuera de rango");
        expect(texto(home)).toContain("Sin fecha válida");
        const id = db.prepare("SELECT id FROM calendario_eventos WHERE guildId = ? AND titulo = ?").get(g, "Evento sin fecha").id;

        const confirmar = await pulsar(`paneladmin_cal_borrar_${id}_p_0`, { guildId: g });
        expect(texto(confirmar)).toContain("¿Borrar el evento?");
        expect(texto(confirmar)).toContain("Sin fecha válida");
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining([`paneladmin_cal_borrarok_${id}_p_0`, `paneladmin_cal_borrarno_${id}_p_0`, "paneladmin_cal_p_0"]),
        );
        await pulsar(`paneladmin_cal_borrarno_${id}_p_0`, { guildId: g });
        expect(calendario.manualesProximos(g).some((e) => e.id === id)).toBe(true);
        expect(auditoria(g, "calendario.borrar")).toBe(0);

        const resultado = await pulsar(`paneladmin_cal_borrarok_${id}_p_0`, { guildId: g });
        expect(texto(resultado)).toContain("Borrado «Evento sin fecha»");
        expect(auditoria(g, "calendario.borrar")).toBe(1);
        const otraVez = await pulsar(`paneladmin_cal_borrarok_${id}_p_0`, { guildId: g });
        expect(texto(otraVez)).toContain("ya no existe");
        expect(auditoria(g, "calendario.borrar")).toBe(1);
    });

    test("borrar el último evento de la página 2 vuelve a una página que ya no existe sin romperse", async () => {
        const g = nuevoServidor();
        const idsEventos = [];
        for (let i = 0; i < 5; i++) {
            const r = calendario.crearManual({
                guildId: g,
                titulo: `Evento ${i}`,
                fecha: "31/12/2099 22:00",
                porId: ADMIN,
            });
            idsEventos.push(r.id);
        }
        const p1 = await pulsar("paneladmin_cal_p_1", { guildId: g });
        expect(texto(p1)).toContain("Evento 4");
        const idPagina2 = idsEventos.at(-1);
        const confirmar = await pulsar(`paneladmin_cal_borrar_${idPagina2}_p_1`, { guildId: g });
        expect(ids(confirmar)).toEqual(expect.arrayContaining([`paneladmin_cal_borrarok_${idPagina2}_p_1`, "paneladmin_cal_p_1"]));
        const resultado = await pulsar(`paneladmin_cal_borrarok_${idPagina2}_p_1`, { guildId: g });
        expect(texto(resultado)).toContain("Evento 3");
        expect(texto(resultado)).not.toContain(`**#${idPagina2}**`);
        expect(texto(resultado)).toContain("Eventos propios: **4**.");
    });

    test("el desplegable heredado sigue borrando y auditando, y los formularios guardan en filas", async () => {
        const g = nuevoServidor();
        const creado = await formulario("paneladmin_cal_nuevo_modal", { titulo: "Nochevieja", fecha: "31/12/2099 22:00" }, { guildId: g });
        expect(texto(creado)).toContain("Nochevieja");
        expect(auditoria(g, "calendario.crear")).toBe(1);
        const mal = await formulario("paneladmin_cal_ajustes_modal", { minutos: "30", competiciones: "laliga, inventada" }, { guildId: g });
        expect(texto(mal)).toContain("No conozco: inventada");
        const ok = await formulario(
            "paneladmin_cal_ajustes_modal",
            { canal: "canal-1", minutos: "30", competiciones: "LaLiga, champions" },
            { guildId: g },
        );
        expect(guildSettings.getSettings(g).calendario.recordatorio_min).toBe(30);
        expect(texto(ok)).toContain("Ajustes guardados");
        expect(auditoria(g, "calendario.ajustes")).toBe(1);

        const [evento] = calendario.manualesProximos(g);
        await seleccionar("paneladmin_cal_borrar", [String(evento.id)], { guildId: g });
        expect(calendario.manualesProximos(g)).toEqual([]);
        expect(auditoria(g, "calendario.borrar")).toBe(1);
    });
});

describe("🗳️ Elecciones por filas", () => {
    test("sin elección deshabilita las acciones y enseña los ajustes en filas con sus botones", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_elec_home", { guildId: g });
        expect(texto(p)).toContain("No hay elecciones en marcha.");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_elec_abrir",
                "paneladmin_elec_confirmar_adelantar",
                "paneladmin_elec_confirmar_cancelar",
                "paneladmin_elec_republicar",
                "paneladmin_elec_canales",
                "paneladmin_elec_duraciones",
                "paneladmin_elec_limites",
                "paneladmin_elec_reglas",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(p).find((b) => b.custom_id === "paneladmin_elec_abrir").disabled).toBe(false);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_elec_confirmar_cancelar").disabled).toBe(true);
    });

    test("en mandato muestra al presidente y ofrece Destituir; cancelar nunca llama Cancelar al botón de volver", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        db.prepare(
            `INSERT INTO elecciones (guildId, estado, creada_por, creada_en, fase_inicio, fase_fin, presidenteId)
             VALUES (?, 'mandato', 'admin', ?, ?, ?, 'presi')`,
        ).run(g, ahora, ahora, ahora + 86400000);
        const p = await pulsar("paneladmin_elec_home", { guildId: g });
        expect(texto(p)).toContain("Mandato");
        expect(texto(p)).toContain("Presidente: <@presi>");
        expect(ids(p)).toContain("paneladmin_elec_confirmar_destituir");
        expect(ids(p)).not.toContain("paneladmin_elec_confirmar_cancelar");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_elec_abrir").disabled).toBe(true);

        const confDestituir = await pulsar("paneladmin_elec_confirmar_destituir", { guildId: g });
        expect(ids(confDestituir)).toEqual(["paneladmin_elec_si_destituir", "paneladmin_elec_home"]);
        expect(botones(confDestituir).find((b) => b.custom_id === "paneladmin_elec_si_destituir").label).toBe("⚖️ Sí, destituir");

        const confCancelar = await pulsar("paneladmin_elec_confirmar_cancelar", { guildId: g });
        expect(ids(confCancelar)).toEqual(["paneladmin_elec_si_cancelar", "paneladmin_elec_home"]);
        const volver = botones(confCancelar).find((b) => b.custom_id === "paneladmin_elec_home");
        expect(volver.label).not.toContain("Cancelar");
        expect(botones(confCancelar).find((b) => b.custom_id === "paneladmin_elec_si_cancelar").label).toContain("Sí, cancelar");
    });

    test("cancelar dos veces seguidas no audita de más; los formularios validan y guardan en V2", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        db.prepare(
            `INSERT INTO elecciones (guildId, estado, creada_por, creada_en, fase_inicio, fase_fin)
             VALUES (?, 'inscripcion', 'admin', ?, ?, ?)`,
        ).run(g, ahora, ahora, ahora + 86400000);
        const conf = await pulsar("paneladmin_elec_confirmar_cancelar", { guildId: g });
        expect(ids(conf)).toEqual(["paneladmin_elec_si_cancelar", "paneladmin_elec_home"]);
        const hecho = await pulsar("paneladmin_elec_si_cancelar", { guildId: g });
        expect(texto(hecho)).toContain("Hecho");
        expect(repo.activa(g)).toBeNull();
        expect(auditoria(g, "elecciones.cancelar")).toBe(1);
        const otraVez = await pulsar("paneladmin_elec_si_cancelar", { guildId: g });
        expect(texto(otraVez)).toContain("❌");
        expect(auditoria(g, "elecciones.cancelar")).toBe(1);

        const mal = await formulario(
            "paneladmin_elec_duraciones_modal",
            { inscripcion: "1", primarias: "0,5", programas: "2", generales: "3", mandato: "0" },
            { guildId: g },
        );
        expect(texto(mal)).toContain("❌ La duración de «mandato»");
        expect(ajustesElecciones.ajustes(g).dias.mandato).toBe(30);
        const ok = await formulario(
            "paneladmin_elec_duraciones_modal",
            { inscripcion: "1", primarias: "0,5", programas: "2", generales: "3", mandato: "15" },
            { guildId: g },
        );
        expect(texto(ok)).toContain("Ajustes guardados");
        expect(ajustesElecciones.ajustes(g).dias).toEqual({
            inscripcion: 1,
            primarias: 0.5,
            programas: 2,
            generales: 3,
            mandato: 15,
        });
        expect(auditoria(g, "elecciones.ajustes")).toBe(1);
    });
});
