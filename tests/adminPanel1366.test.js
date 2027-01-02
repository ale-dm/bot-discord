// 🩺 Panel admin (#1366): copias, tareas programadas y mensajes programados en Components V2 por filas. Conserva
// ids, permisos, reglas, auditoría y el CSV adjunto; cubre sin copias, copia de hoy existente y confirmación de
// sustituir, fallo e integridad de la copia, tarea en curso/fallida/inexistente, 25 tareas paginadas, 0 mensajes,
// cancelar un mensaje con confirmación (confirmar dos veces, otro ya enviado), datos y mensajes anteriores, y sin permiso de admin.
const fs = require("fs");
const os = require("os");
const path = require("path");

const dirCopias = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-admin-1366-"));
process.env.BACKUP_DIR = dirCopias;
process.env.BACKUP_KEEP = "7";

const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const backups = require("../src/systems/backups");
const programados = require("../src/systems/mensajesProgramados");
const tareas = require("../src/core/tareasRegistro");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas, titulo } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1366-${++n}`;

function servidor(guildId) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        ownerId: "999999999999999999",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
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
        client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
        message: { id: "msg-1366", flags: FLAG_V2, attachments: [], components: [] },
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
    return { payload, i };
}

async function cerrar(customId, extra = {}) {
    const { payload, i } = await pulsar(customId, extra);
    comprobarV2(payload, customId);
    return { payload, i };
}

async function elegir(customId, values, extra = {}) {
    const i = interaccion({ customId, values, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

async function recorrer(customId, extra = {}) {
    const vistas = [];
    let id = customId;
    for (let p = 0; p < 40 && id; p++) {
        const { payload } = await cerrar(id, extra);
        vistas.push(payload);
        id = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
    }
    return vistas;
}

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

const crearCopia = (fichero, bytes = 2048) => fs.writeFileSync(path.join(dirCopias, fichero), Buffer.alloc(bytes, 1));

const tarea = (extra = {}) => ({
    indice: 0,
    nombre: "Tarea de prueba",
    expr: "0 * * * *",
    siguiente: Date.now() + 60_000,
    enCurso: false,
    ultima: null,
    ...extra,
});

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    fs.rmSync(dirCopias, { recursive: true, force: true });
    fs.mkdirSync(dirCopias, { recursive: true });
    tareas._reiniciar();
    db.prepare("DELETE FROM tareas_ejecuciones").run();
    db.prepare("DELETE FROM mensajes_programados").run();
});

afterEach(() => {
    jest.restoreAllMocks();
});

afterAll(() => {
    fs.rmSync(dirCopias, { recursive: true, force: true });
});

describe("💾 Copias de seguridad", () => {
    test("sin copias: V2 con estado, ayuda y botón para hacer una", async () => {
        const { payload } = await cerrar("paneladmin_sis_copias");
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("⚠️ La copia de hoy **todavía no existe**.");
        expect(t).toContain("Todavía no hay ninguna copia.");
        expect(t).toContain(`Se conservan las últimas **${backups.BACKUP_KEEP}**`);
        expect(ids(payload)).toEqual(
            expect.arrayContaining(["paneladmin_sis_copia_hacer", "paneladmin_sis_copias", "paneladmin_sis_home"]),
        );
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_sis_copia_hacer").label).toBe("💾 Hacer copia ahora");
        expect(selects(payload)).toHaveLength(0);
    });

    test("con la copia de hoy se ven las copias, el estado y la confirmación de sustituir", async () => {
        crearCopia("banco-2026-12-30.db", 2048);
        crearCopia(`banco-${backups.fechaLocal()}.db`, 4096);
        const g = nuevoServidor();
        const { payload } = await cerrar("paneladmin_sis_copias", { guildId: g });
        const t = texto(payload);
        expect(t).toContain("✅ La copia de hoy **ya existe**.");
        expect(t).toContain("`banco-2026-12-30.db` · 2 KB");
        expect(t).toContain(`\`banco-${backups.fechaLocal()}.db\` · 4 KB`);
        expect(t).toContain("La copia de hoy ya existe: hacer otra la sustituye.");

        const { payload: confirmar, i } = await cerrar("paneladmin_sis_copia_hacer", { guildId: g });
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(titulo(confirmar)).toBe("¿Sustituir la copia de hoy?");
        expect(texto(confirmar)).toContain("hacer otra la sustituye");
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining(["paneladmin_sis_copia_confirmar", "paneladmin_sis_copias", "paneladmin_sis_home"]),
        );
        expect(auditoria(g, "backup.manual")).toBe(0);

        const cancelada = await cerrar("paneladmin_sis_copias", { guildId: g });
        expect(texto(cancelada.payload)).toContain("✅ La copia de hoy **ya existe**.");
    });

    test("hacer copia: deferUpdate + editReply, resultado con auditoría y sustituida", async () => {
        const g = nuevoServidor();
        crearCopia(`banco-${backups.fechaLocal()}.db`, 4096);
        jest.spyOn(backups, "hacerBackup").mockResolvedValue({
            fichero: `banco-${backups.fechaLocal()}.db`,
            bytes: 4096,
            ms: 123,
            borradas: 0,
            integra: true,
        });
        const { payload, i } = await cerrar("paneladmin_sis_copia_confirmar", { guildId: g });
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(i.editReply).toHaveBeenCalled();
        expect(titulo(payload)).toBe("✅ Copia hecha");
        expect(texto(payload)).toContain(`banco-${backups.fechaLocal()}.db`);
        expect(texto(payload)).toContain("4 KB, 123 ms");
        const [fila] = db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = 'backup.manual'").all(g);
        expect(JSON.parse(fila.details)).toMatchObject({
            fichero: `banco-${backups.fechaLocal()}.db`,
            bytes: 4096,
            ms: 123,
            sustituida: true,
            integra: true,
        });
    });

    test("copia no íntegra o error al hacerla: título corto y el detalle debajo", async () => {
        const g = nuevoServidor();
        jest.spyOn(backups, "hacerBackup").mockResolvedValueOnce({
            fichero: `banco-${backups.fechaLocal()}.db`,
            bytes: 0,
            ms: 5,
            borradas: 0,
            integra: false,
            motivo: "database disk image is malformed",
        });
        const mala = await cerrar("paneladmin_sis_copia_hacer", { guildId: g });
        expect(titulo(mala.payload)).toBe("❌ La copia no pasó la comprobación");
        expect(texto(mala.payload)).toContain("database disk image is malformed");
        expect(texto(mala.payload)).toContain("Las anteriores se conservan.");
        expect(auditoria(g, "backup.manual")).toBe(1);

        const g2 = nuevoServidor();
        jest.spyOn(backups, "hacerBackup").mockRejectedValueOnce(new Error(`disco lleno ${"x".repeat(500)}`));
        const fallo = await cerrar("paneladmin_sis_copia_hacer", { guildId: g2 });
        expect(titulo(fallo.payload)).toBe("❌ No se pudo hacer la copia");
        expect(texto(fallo.payload)).toContain("disco lleno");
        expect(auditoria(g2, "backup.manual")).toBe(0);
    });
});

describe("🕒 Tareas programadas", () => {
    test("filas con estado, última ejecución, próxima y su botón para lanzar", async () => {
        jest.spyOn(tareas, "listar").mockReturnValue([
            tarea({ indice: 0, nombre: "Tarea sin ejecutar" }),
            tarea({
                indice: 1,
                nombre: "Tarea correcta",
                ultima: { inicio: Date.now() - 60_000, ms: 42, ok: true, error: null },
            }),
            tarea({
                indice: 2,
                nombre: "Tarea rota",
                ultima: { inicio: Date.now() - 60_000, ms: 7, ok: false, error: "se rompió" },
            }),
            tarea({ indice: 3, nombre: "Tarea lenta", enCurso: true }),
        ]);
        const { payload } = await cerrar("paneladmin_sis_tareas");
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("⚪ Tarea sin ejecutar");
        expect(t).toContain("sin ejecutar");
        expect(t).toContain("✅ Tarea correcta");
        expect(t).toContain("42 ms");
        expect(t).toContain("❌ Tarea rota");
        expect(t).toContain("se rompió");
        expect(t).toContain("⏳ Tarea lenta");
        expect(t).toContain("en curso");
        expect(t).toContain("próxima");
        expect(t).toContain("Elige una para lanzarla ahora, como si fuera su hora.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_sis_tarea_sel_0",
                "paneladmin_sis_tarea_sel_1",
                "paneladmin_sis_tarea_sel_2",
                "paneladmin_sis_tarea_sel_3",
                "paneladmin_sis_tareas",
                "paneladmin_sis_tareas_csv",
                "paneladmin_sis_home",
            ]),
        );
        expect(selects(payload)).toHaveLength(0);
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_sis_tarea_sel_0").label).toBe("Lanzar ▸");
    });

    test("confirmación de lanzar con sus avisos; cancelar y ejecutar con auditoría", async () => {
        const g = nuevoServidor();
        const resumen = tarea({ indice: 0, nombre: "Resumen semanal de prueba" });
        jest.spyOn(tareas, "listar")
            .mockReturnValueOnce([resumen])
            .mockReturnValue([{ ...resumen, ultima: { inicio: Date.now(), ms: 10, ok: true, error: null } }]);
        const { payload: confirmacion, i: elige } = await cerrar("paneladmin_sis_tarea_sel_0", { guildId: g });
        expect(elige.deferUpdate).toHaveBeenCalledWith();
        expect(titulo(confirmacion)).toBe("🕒 ¿Lanzar esta tarea ahora?");
        expect(texto(confirmacion)).toContain("Resumen semanal de prueba");
        expect(texto(confirmacion)).toContain("no se repetirá");
        expect(ids(confirmacion)).toEqual(expect.arrayContaining(["paneladmin_sis_tarea_ok_0", "paneladmin_sis_tareas"]));
        expect(botones(confirmacion).find((b) => b.custom_id === "paneladmin_sis_tarea_ok_0").label).toBe("▶️ Lanzar");

        const cancelar = await cerrar("paneladmin_sis_tareas", { guildId: g });
        expect(texto(cancelar.payload)).toContain("Elige una para lanzarla ahora, como si fuera su hora.");

        const lanzar = jest.spyOn(tareas, "lanzar").mockResolvedValue({ estado: "hecha", nombre: resumen.nombre });
        const { payload: resultado, i } = await cerrar("paneladmin_sis_tarea_ok_0", { guildId: g });
        expect(lanzar).toHaveBeenCalledWith(0);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(titulo(resultado)).toBe("✅ Tarea lanzada");
        expect(texto(resultado)).toContain("**Resumen semanal de prueba** lanzada.");
        expect(auditoria(g, "tarea.manual")).toBe(1);
        const [audit] = db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = 'tarea.manual'").all(g);
        expect(JSON.parse(audit.details)).toEqual({ tarea: "Resumen semanal de prueba" });
    });

    test("tarea con aviso de DMs, en curso, fallida e inexistente: títulos cortos y detalle", async () => {
        const g = nuevoServidor();
        const conDm = tarea({ indice: 0, nombre: "Recordatorio de partido" });
        jest.spyOn(tareas, "listar").mockReturnValue([conDm]);
        const confirmacion = await cerrar("paneladmin_sis_tarea_sel_0", { guildId: g });
        expect(texto(confirmacion.payload)).toContain("Puede mandar DMs a usuarios.");

        jest.spyOn(tareas, "lanzar").mockResolvedValueOnce({ estado: "en_curso", nombre: conDm.nombre });
        const enCurso = await cerrar("paneladmin_sis_tarea_ok_0", { guildId: g });
        expect(titulo(enCurso.payload)).toBe("⏳ Esa tarea ya está en marcha");
        expect(texto(enCurso.payload)).toContain("espera a que termine");
        expect(auditoria(g, "tarea.manual")).toBe(0);

        const g2 = nuevoServidor();
        const rota = tarea({ indice: 0, nombre: "Tarea rota" });
        jest.spyOn(tareas, "listar")
            .mockReturnValueOnce([rota])
            .mockReturnValue([{ ...rota, ultima: { inicio: Date.now(), ms: 5, ok: false, error: "falló al guardar" } }]);
        jest.spyOn(tareas, "lanzar").mockResolvedValueOnce({ estado: "hecha", nombre: rota.nombre });
        const fallo = await cerrar("paneladmin_sis_tarea_ok_0", { guildId: g2 });
        expect(titulo(fallo.payload)).toBe("❌ La tarea falló");
        expect(texto(fallo.payload)).toContain("falló al guardar");
        expect(auditoria(g2, "tarea.manual")).toBe(1);

        const g3 = nuevoServidor();
        jest.spyOn(tareas, "listar").mockReturnValue([]);
        jest.spyOn(tareas, "lanzar").mockClear();
        const noExiste = await cerrar("paneladmin_sis_tarea_ok_7", { guildId: g3 });
        expect(titulo(noExiste.payload)).toBe("❌ Esa tarea ya no existe");
        expect(texto(noExiste.payload)).toContain("Vuelve a Tareas");
        expect(tareas.lanzar).not.toHaveBeenCalled();
        expect(auditoria(g3, "tarea.manual")).toBe(0);
    });

    test("25 tareas con nombres de 100 caracteres se paginan sin perder ninguna y con su botón", async () => {
        const g = nuevoServidor();
        const lista = Array.from({ length: 25 }, (_, i) =>
            tarea({ indice: i, nombre: (`Tarea ${String(i).padStart(2, "0")} ` + "x".repeat(100)).slice(0, 100) }),
        );
        jest.spyOn(tareas, "listar").mockReturnValue(lista);
        const vistas = await recorrer("paneladmin_sis_tareas", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = vistas.map(texto).join("\n");
        for (const t of lista) expect(todo).toContain(t.nombre);
        const lanzar = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => /^paneladmin_sis_tarea_sel_\d+$/.test(id)),
        );
        expect(new Set(lanzar).size).toBe(25);
        expect(todo).toMatch(/Página 1\/\d+/);
    });

    test("el desplegable de antes sigue abriendo la confirmación", async () => {
        jest.spyOn(tareas, "listar").mockReturnValue([tarea({ indice: 0, nombre: "Resumen semanal" })]);
        const { payload } = await elegir("paneladmin_sis_tarea_sel", ["0"]);
        comprobarV2(payload, "desplegable viejo de tareas");
        expect(titulo(payload)).toBe("🕒 ¿Lanzar esta tarea ahora?");
        expect(ids(payload)).toContain("paneladmin_sis_tarea_ok_0");
        const vieja = await elegir("paneladmin_sis_tarea_sel", ["99"]);
        comprobarV2(vieja.payload, "desplegable viejo tarea inexistente");
        expect(titulo(vieja.payload)).toBe("❌ Esa tarea ya no existe");
    });
});

describe("✉️ Mensajes programados", () => {
    test("0 mensajes: V2 con la ayuda y sin filas", async () => {
        const g = nuevoServidor();
        const { payload } = await cerrar("paneladmin_sis_msgs", { guildId: g });
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("No hay ningún mensaje pendiente.");
        expect(t).toContain("/mensaje usuario:");
        expect(t).toContain("Salen con un margen de 5 minutos");
        expect(ids(payload)).toEqual(expect.arrayContaining(["paneladmin_sis_msgs", "paneladmin_sis_home"]));
        expect(selects(payload)).toHaveLength(0);
    });

    test("pendientes en filas con destino, hora, caracteres y su botón de cancelar sin enseñar el texto", async () => {
        const g = nuevoServidor();
        const r1 = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000001",
            destinoNombre: "Ana_*rara*",
            texto: "contenido privado",
            enviarEn: Date.now() + 3600_000,
        });
        const r2 = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000002",
            texto: "otro secreto",
            enviarEn: Date.now() + 7200_000,
        });
        const { payload } = await cerrar("paneladmin_sis_msgs", { guildId: g });
        const t = texto(payload);
        expect(t).toContain(`**#${r1.id}**`);
        expect(t).toContain(`**#${r2.id}**`);
        expect(t).toContain("<@600000000000000001>");
        expect(t).toContain("17 caracteres");
        expect(t).not.toContain("contenido privado");
        expect(t).not.toContain("otro secreto");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                `paneladmin_sis_msgs_cancelar_${r1.id}`,
                `paneladmin_sis_msgs_cancelar_${r2.id}`,
                "paneladmin_sis_msgs",
                "paneladmin_sis_home",
            ]),
        );
        expect(botones(payload).find((b) => b.custom_id === `paneladmin_sis_msgs_cancelar_${r1.id}`).label).toBe("🗑️ Cancelar");
    });

    test("cancelar pide confirmación y solo confirma; confirmar dos veces avisa sin auditar de más", async () => {
        const g = nuevoServidor();
        const r = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000003",
            destinoNombre: "Ana",
            texto: "secreto",
            enviarEn: Date.now() + 3600_000,
        });
        const confirmar = await cerrar(`paneladmin_sis_msgs_cancelar_${r.id}`, { guildId: g });
        expect(confirmar.i.deferUpdate).toHaveBeenCalledWith();
        expect(titulo(confirmar.payload)).toBe(`¿Cancelar el mensaje #${r.id}?`);
        const t = texto(confirmar.payload);
        expect(t).toContain("**Destinatario:** <@600000000000000003> (Ana)");
        expect(t).toMatch(/\*\*Hora:\*\* <t:\d+:F>/);
        expect(t).toContain("**Caracteres:** 7");
        expect(t).not.toContain("secreto");
        expect(ids(confirmar.payload)).toEqual(expect.arrayContaining([`paneladmin_sis_msgs_cancelar_ok_${r.id}`, "paneladmin_sis_msgs"]));
        expect(botones(confirmar.payload).find((b) => b.custom_id === `paneladmin_sis_msgs_cancelar_ok_${r.id}`).label).toBe(
            "🗑️ Sí, cancelar",
        );
        expect(botones(confirmar.payload).find((b) => b.custom_id === "paneladmin_sis_msgs").label).toBe("↩️ No, volver");
        expect(programados.listarPendientes(g)).toHaveLength(1);
        expect(auditoria(g, "mensaje.cancelado")).toBe(0);

        const volver = await cerrar("paneladmin_sis_msgs", { guildId: g });
        expect(texto(volver.payload)).toContain(`**#${r.id}**`);
        expect(programados.listarPendientes(g)).toHaveLength(1);

        const { payload, i } = await cerrar(`paneladmin_sis_msgs_cancelar_ok_${r.id}`, { guildId: g });
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(texto(payload)).toContain(`🗑️ Mensaje #${r.id} cancelado.`);
        expect(texto(payload)).toContain("No hay ningún mensaje pendiente.");
        expect(programados.listarPendientes(g)).toHaveLength(0);
        expect(db.prepare("SELECT estado, texto FROM mensajes_programados WHERE id = ?").get(r.id)).toEqual({
            estado: "cancelado",
            texto: null,
        });
        expect(auditoria(g, "mensaje.cancelado")).toBe(1);

        const otraVez = await cerrar(`paneladmin_sis_msgs_cancelar_ok_${r.id}`, { guildId: g });
        expect(titulo(otraVez.payload)).toBe("❌ Ese mensaje ya no está pendiente");
        expect(texto(otraVez.payload)).toContain("ya había salido o se canceló");
        expect(auditoria(g, "mensaje.cancelado")).toBe(1);
    });

    test("cancelar uno ya enviado o si sale antes de confirmar; el desplegable de antes también pide confirmación", async () => {
        const g = nuevoServidor();
        const r = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000004",
            texto: "salió",
            enviarEn: Date.now() + 3600_000,
        });
        db.prepare("UPDATE mensajes_programados SET estado = 'enviado', texto = NULL WHERE id = ?").run(r.id);
        const boton = await cerrar(`paneladmin_sis_msgs_cancelar_${r.id}`, { guildId: g });
        expect(titulo(boton.payload)).toBe("❌ Ese mensaje ya no está pendiente");
        expect(auditoria(g, "mensaje.cancelado")).toBe(0);

        const viejo = await elegir("paneladmin_sis_msgs_cancelar", [String(r.id)], { guildId: g });
        comprobarV2(viejo.payload, "desplegable viejo mensaje enviado");
        expect(titulo(viejo.payload)).toBe("❌ Ese mensaje ya no está pendiente");

        const pendiente = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000005",
            texto: "pendiente",
            enviarEn: Date.now() + 3600_000,
        });
        const eleccion = await elegir("paneladmin_sis_msgs_cancelar", [String(pendiente.id)], { guildId: g });
        comprobarV2(eleccion.payload, "desplegable viejo cancelar");
        expect(titulo(eleccion.payload)).toBe(`¿Cancelar el mensaje #${pendiente.id}?`);
        expect(ids(eleccion.payload)).toContain(`paneladmin_sis_msgs_cancelar_ok_${pendiente.id}`);
        expect(programados.listarPendientes(g).map((m) => m.id)).toContain(pendiente.id);
        expect(auditoria(g, "mensaje.cancelado")).toBe(0);

        const cancelado = await cerrar(`paneladmin_sis_msgs_cancelar_ok_${pendiente.id}`, { guildId: g });
        expect(texto(cancelado.payload)).toContain(`🗑️ Mensaje #${pendiente.id} cancelado.`);
        expect(auditoria(g, "mensaje.cancelado")).toBe(1);

        const saleAntes = programados.programar({
            guildId: g,
            autorId: ADMIN,
            destinoId: "600000000000000006",
            texto: "sale entre medias",
            enviarEn: Date.now() + 3600_000,
        });
        const confirmar = await cerrar(`paneladmin_sis_msgs_cancelar_${saleAntes.id}`, { guildId: g });
        expect(titulo(confirmar.payload)).toBe(`¿Cancelar el mensaje #${saleAntes.id}?`);
        db.prepare("UPDATE mensajes_programados SET estado = 'enviado', texto = NULL WHERE id = ?").run(saleAntes.id);
        const tarde = await cerrar(`paneladmin_sis_msgs_cancelar_ok_${saleAntes.id}`, { guildId: g });
        expect(titulo(tarde.payload)).toBe("❌ Ese mensaje ya no está pendiente");
        expect(texto(tarde.payload)).toContain("ya había salido o se canceló");
        expect(auditoria(g, "mensaje.cancelado")).toBe(1);
    });
});

describe("🩺 Extras: mensajes viejos, permisos y doble pulsación", () => {
    test("un mensaje anterior al cambio pasa a V2 al pulsar sus botones de siempre", async () => {
        const g = nuevoServidor();
        const viejo = {
            id: "msg-viejo-1366",
            flags: 0,
            content: "Panel antiguo",
            embeds: [{ data: { title: "Viejo" } }],
            attachments: [],
        };
        for (const customId of ["paneladmin_sis_copias", "paneladmin_sis_tareas", "paneladmin_sis_msgs"]) {
            const { payload } = await cerrar(customId, { guildId: g, message: viejo });
            expect(payload.content ?? null).toBeNull();
            expect(payload.embeds ?? []).toEqual([]);
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        }
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = nuevoServidor();
        for (const customId of [
            "paneladmin_sis_copias",
            "paneladmin_sis_copia_hacer",
            "paneladmin_sis_tareas",
            "paneladmin_sis_tarea_sel_0",
            "paneladmin_sis_tarea_ok_0",
            "paneladmin_sis_msgs",
            "paneladmin_sis_msgs_cancelar_1",
            "paneladmin_sis_msgs_cancelar_ok_1",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        for (const customId of ["paneladmin_sis_tarea_sel", "paneladmin_sis_msgs_cancelar"]) {
            const i = interaccion({ customId, guildId: g, admin: false, values: ["0"] });
            await paneladmin.handleStringSelect(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
    });

    test("pulsar dos veces seguidas Refrescar deja dos pantallas V2 válidas", async () => {
        const g = nuevoServidor();
        for (const customId of ["paneladmin_sis_copias", "paneladmin_sis_tareas", "paneladmin_sis_msgs"]) {
            const a = await cerrar(customId, { guildId: g });
            const b = await cerrar(customId, { guildId: g });
            expect(texto(a.payload)).toBe(texto(b.payload));
        }
    });
});
