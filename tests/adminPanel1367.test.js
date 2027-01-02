// 🔊 Panel admin (#1367): sonidos y propuestas en Components V2 por filas. Conserva ids de siempre, permisos, reglas,
// auditoría y el comportamiento de probar (no edita el mensaje); cubre 0 sonidos, más de 25, sonido borrado mientras
// se edita, sin canal de voz al probar, propuesta ya resuelta, fichero de propuesta borrado, pulsar dos veces, mensajes
// anteriores, @menciones seguras y sin permiso de admin.
const fs = require("fs");
const os = require("os");
const path = require("path");

const dirSonidos = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-admin-1367-"));
process.env.SONIDOS_DIR = dirSonidos;

const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const sonidos = require("../src/systems/sonidos");
const propuestas = require("../src/systems/sonidos/propuestas");
const presencia = require("../src/systems/presencia");
const ajustes = require("../src/systems/sonidos/ajustes");
const eventos = require("../src/systems/sonidos/eventos");
const guildSettings = require("../src/systems/guildSettings");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas, titulo } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1367-${++n}`;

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

function campos(valores = {}, roles = []) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "0",
        getSelectedRoles: () => new Map(roles.map((r) => [r, {}])),
        getUploadedFiles: () => (valores.archivo ? { first: () => valores.archivo } : null),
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
        member: { permissions: permisos, voice: { channel: null } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
            users: { fetch: jest.fn(async () => ({ send: jest.fn(async () => {}) })) },
        },
        message: { id: "msg-1367", flags: FLAG_V2, attachments: [], components: [] },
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
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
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

async function modal(customId, valores = {}, roles = [], extra = {}) {
    const i = interaccion({ customId, fields: campos(valores, roles), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

async function recorrer(customId, extra = {}, filtro = null) {
    const vistas = [];
    let id = customId;
    for (let p = 0; p < 60 && id; p++) {
        const { payload } = await cerrar(id, extra);
        vistas.push(payload);
        id = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
        if (filtro && !filtro(payload)) break;
    }
    return vistas;
}

const archivo = (extra = {}) => ({
    nombreArchivo: "risa.mp3",
    url: "https://x",
    tamano: 10,
    fetchFn: async () => ({ ok: true, headers: { get: () => null }, arrayBuffer: async () => Buffer.from("audio") }),
    ...extra,
});

async function crearSonido(guildId, nombre, extra = {}) {
    const r = await sonidos.guardar(guildId, { nombre, archivo: archivo(extra), userId: ADMIN });
    expect(r.ok).toBe(true);
    return r.sonido;
}

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => Buffer.alloc(500, 1).buffer }));
});

afterEach(() => jest.restoreAllMocks());

afterAll(() => {
    fs.rmSync(dirSonidos, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});

describe("🔊 Portada de Sonidos", () => {
    test("0 sonidos: V2 por filas, Subir activo y probar, editar y borrar deshabilitados", async () => {
        const g = nuevoServidor();
        const { payload } = await cerrar("paneladmin_sonidos_home", { guildId: g });
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        const t = texto(payload);
        expect(t).toContain("Sonidos del servidor: **0**");
        expect(t).toContain("Todavía no hay ningún sonido.");
        expect(t).toContain("Sin horario de silencio");
        expect(t).toContain("Modo caos desactivado");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_sonidos_subir",
                "paneladmin_sonidos_probar",
                "paneladmin_sonidos_editar",
                "paneladmin_sonidos_borrar",
                "paneladmin_sonidos_eventos",
                "paneladmin_sonidos_ranking",
                "paneladmin_sonidos_prop",
                "paneladmin_sonidos_ajustes",
                "paneladmin_sonidos_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_sonidos_subir").disabled).toBeFalsy();
        for (const id of ["probar", "editar", "borrar"]) {
            expect(botones(payload).find((b) => b.custom_id === `paneladmin_sonidos_${id}`).disabled).toBe(true);
        }
    });

    test("con sonidos, cuenta total y más de 25 se paginan en las pantallas de elegir sin perder ninguno", async () => {
        const g = nuevoServidor();
        for (let i = 1; i <= 30; i++) await crearSonido(g, `Sonido ${String(i).padStart(2, "0")}`);
        const { payload } = await cerrar("paneladmin_sonidos_home", { guildId: g });
        expect(texto(payload)).toContain("Sonidos del servidor: **30**");

        for (const modo of ["borrar", "probar", "editar"]) {
            const vistas = await recorrer(`paneladmin_sonidos_${modo}`, { guildId: g });
            const t = vistas.map(texto).join("\n");
            expect(vistas.length).toBeGreaterThan(1);
            expect(t).toContain("Sonido 01");
            expect(t).toContain("Sonido 30");
            const botonesFila = vistas
                .flatMap((p) => botones(p).map((b) => b.custom_id))
                .filter((id) => new RegExp(`^paneladmin_sonidos_${modo}_\\d+$`).test(id));
            expect(new Set(botonesFila).size).toBe(30);
        }
    });

    test("la portada muestra las propuestas pendientes y el modo caos se toca en Ajustes", async () => {
        const g = nuevoServidor();
        await propuestas.proponer(g, { nombre: "Risa", userId: "u1", archivo: archivo() });
        const { payload } = await cerrar("paneladmin_sonidos_home", { guildId: g });
        expect(texto(payload)).toContain("📥 Sonidos propuestos (1)");
        expect(texto(payload)).toContain("1 pendiente de revisar.");
        const ajustesVista = await cerrar("paneladmin_sonidos_ajustes", { guildId: g });
        expect(ids(ajustesVista.payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_sonidos_horario",
                "paneladmin_sonidos_fuera",
                "paneladmin_sonidos_xp",
                "paneladmin_sonidos_caos",
            ]),
        );
        const caos = await cerrar("paneladmin_sonidos_caos", { guildId: g });
        expect(texto(caos.payload)).toContain("Modo caos activado");
        expect(guildSettings.getSettings(g).sonidos.caos).toBe(true);
        expect(auditoria(g, "sonidos.caos")).toBe(1);
    });
});

describe("✏️ Elegir sonido y editar", () => {
    test("editar abre las opciones por filas (renombrar, archivo, volumen, categoría y roles) y guarda con V2", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Caja");
        const { payload: lista } = await cerrar(`paneladmin_sonidos_editar_${s.id}`, { guildId: g });
        const t = texto(lista);
        expect(t).toContain("Reproducciones: **0**");
        expect(ids(lista)).toEqual(
            expect.arrayContaining([
                `paneladmin_sonidos_renombrar_${s.id}`,
                `paneladmin_sonidos_archivo_${s.id}`,
                `paneladmin_sonidos_volumen_${s.id}`,
                `paneladmin_sonidos_categoria_${s.id}`,
                `paneladmin_sonidos_roles_${s.id}`,
                "paneladmin_sonidos_editar",
                "paneladmin_sonidos_home",
            ]),
        );

        const ren = interaccion({ customId: `paneladmin_sonidos_renombrar_${s.id}`, guildId: g });
        await paneladmin.handleButton(ren.client, ren);
        expect(ren.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`paneladmin_sonidos_modal_renombrar_${s.id}`);
        const renOk = await modal(`paneladmin_sonidos_modal_renombrar_${s.id}`, { nombre: "Caja nueva" }, [], { guildId: g });
        comprobarV2(renOk.payload, "renombrar");
        expect(titulo(renOk.payload)).toBe("✅ Sonido renombrado");
        expect(texto(renOk.payload)).toContain("**Caja nueva**");
        expect(sonidos.obtener(g, s.id).nombre).toBe("Caja nueva");
        expect(botones(renOk.payload).find((b) => b.custom_id === `paneladmin_sonidos_editar_${s.id}`)).toBeTruthy();

        const arch = interaccion({ customId: `paneladmin_sonidos_archivo_${s.id}`, guildId: g });
        await paneladmin.handleButton(arch.client, arch);
        expect(arch.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`paneladmin_sonidos_modal_archivo_${s.id}`);
        const archOk = await modal(
            `paneladmin_sonidos_modal_archivo_${s.id}`,
            { archivo: { name: "nuevo.mp3", url: "https://cdn/x", size: 500 } },
            [],
            { guildId: g },
        );
        comprobarV2(archOk.payload, "archivo");
        expect(titulo(archOk.payload)).toBe("✅ Archivo cambiado");
        expect(sonidos.obtener(g, s.id).archivo).toMatch(/\.mp3$/);

        const volMal = await modal(`paneladmin_sonidos_modal_volumen_${s.id}`, { volumen: "1" }, [], { guildId: g });
        expect(titulo(volMal.payload)).toBe("❌ No se pudo guardar el volumen");
        expect(texto(volMal.payload)).toMatch(/entre 25 y 200/);
        const vol = await modal(`paneladmin_sonidos_modal_volumen_${s.id}`, { volumen: "150" }, [], { guildId: g });
        expect(titulo(vol.payload)).toBe("✅ Volumen guardado");
        expect(sonidos.obtener(g, s.id).volumen).toBe(150);
        const cat = await modal(`paneladmin_sonidos_modal_categoria_${s.id}`, { categoria: "memes" }, [], { guildId: g });
        expect(titulo(cat.payload)).toBe("✅ Categoría guardada");
        expect(texto(cat.payload)).toContain("está en «memes»");
        const roles = await modal(`paneladmin_sonidos_modal_roles_${s.id}`, {}, ["r1", "r2"], { guildId: g });
        expect(titulo(roles.payload)).toBe("✅ Roles guardados");
        expect(ajustes.rolesDe(s.id)).toEqual(["r1", "r2"]);
    });

    test("sonido borrado mientras se edita: botón, desplegable y formulario avisan con título y detalle", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Fantasma");
        sonidos.borrar(g, s.id);
        for (const id of [
            `paneladmin_sonidos_renombrar_${s.id}`,
            `paneladmin_sonidos_volumen_${s.id}`,
            `paneladmin_sonidos_editar_${s.id}`,
            `paneladmin_sonidos_probar_${s.id}`,
            `paneladmin_sonidos_borrar_${s.id}`,
        ]) {
            const { payload } = await cerrar(id, { guildId: g });
            expect(titulo(payload)).toBe("❌ Ese sonido ya no existe");
            expect(texto(payload)).toContain("Vuelve a Sonidos para ver la lista actual.");
        }
        for (const customId of [
            "paneladmin_sonidos_probar_select",
            "paneladmin_sonidos_editar_select",
            "paneladmin_sonidos_borrar_select",
        ]) {
            const { payload } = await elegir(customId, [String(s.id)], { guildId: g });
            comprobarV2(payload, customId);
            expect(titulo(payload)).toBe("❌ Ese sonido ya no existe");
        }
        const m = await modal(`paneladmin_sonidos_modal_volumen_${s.id}`, { volumen: "100" }, [], { guildId: g });
        expect(titulo(m.payload)).toBe("❌ Ese sonido ya no existe");
        const m2 = await modal(`paneladmin_sonidos_modal_renombrar_${s.id}`, { nombre: "Otro" }, [], { guildId: g });
        expect(titulo(m2.payload)).toBe("❌ Ese sonido ya no existe");
    });

    test("borrar es en dos pasos: elegir pantalla y pulsar la fila; después la fila repetida avisa", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Borrame");
        const { payload: elegirVista } = await cerrar("paneladmin_sonidos_borrar", { guildId: g });
        expect(texto(elegirVista)).toContain("Borrame");
        expect(sonidos.obtener(g, s.id)).toBeTruthy();

        const { payload } = await cerrar(`paneladmin_sonidos_borrar_${s.id}`, { guildId: g });
        expect(texto(payload)).toContain("🗑️ Borrado **Borrame**");
        expect(sonidos.obtener(g, s.id)).toBeNull();

        const otra = await cerrar(`paneladmin_sonidos_borrar_${s.id}`, { guildId: g });
        expect(titulo(otra.payload)).toBe("❌ Ese sonido ya no existe");
    });
});

describe("▶ Probar sin editar el mensaje", () => {
    test("sin canal de voz: deferUpdate y followUp V2 efímero con título y detalle, sin tocar el mensaje", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Bocina");
        jest.spyOn(presencia, "actual").mockReturnValue(null);
        const i = interaccion({ customId: `paneladmin_sonidos_probar_${s.id}`, guildId: g });
        await paneladmin.handleButton(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        await new Promise((r) => setImmediate(r));
        const aviso = ultimo(i.followUp);
        expect(aviso.flags & FLAG_V2).toBe(FLAG_V2);
        expect(aviso.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(aviso.allowedMentions).toEqual({ parse: [] });
        expect(titulo(aviso)).toBe("❌ No se pudo probar");
        expect(texto(aviso)).toMatch(/Entra en un canal de voz/);
    });

    test("con canal de voz avisa de que suena, sin editar, y una mención en el nombre no avisa a nadie", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "@everyone");
        const canal = { id: "c-voz", name: "General" };
        jest.spyOn(sonidos, "reproducir").mockImplementation(async (guildId, ch, sonido, deps) => {
            deps.alEmpezar?.({ entroAlCanal: true });
            return { ok: true };
        });
        const i = interaccion({
            customId: `paneladmin_sonidos_probar_${s.id}`,
            guildId: g,
            member: { permissions: PERMISOS, voice: { channel: canal } },
        });
        await paneladmin.handleButton(i.client, i);
        await new Promise((r) => setImmediate(r));
        expect(i.editReply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        const aviso = ultimo(i.followUp);
        expect(aviso.flags & FLAG_V2).toBe(FLAG_V2);
        expect(aviso.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(titulo(aviso)).toBe("🔊 Sonando");
        expect(texto(aviso)).toContain("General");
        expect(texto(aviso)).not.toContain("@everyone");
        expect(aviso.allowedMentions).toEqual({ parse: [] });
    });
});

describe("🔔 Eventos, ranking y ajustes", () => {
    test("eventos por filas: asignar, quitar e intervalo; un sonido borrado se avisa", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Fanfarria");
        const { payload: inicial } = await cerrar("paneladmin_sonidos_eventos", { guildId: g });
        expect(texto(inicial)).toContain("Sin sonido asignado");
        expect(botones(inicial).find((b) => b.custom_id === "paneladmin_sonidos_evento_quitar_logro").disabled).toBe(true);
        for (const evento of Object.keys(eventos.EVENTOS)) {
            expect(botones(inicial).find((b) => b.custom_id === `paneladmin_sonidos_evento_${evento}`)).toBeTruthy();
            expect(botones(inicial).find((b) => b.custom_id === `paneladmin_sonidos_evento_quitar_${evento}`)).toBeTruthy();
        }
        const elegir = await cerrar("paneladmin_sonidos_evento_logro", { guildId: g });
        expect(botones(elegir.payload).find((b) => b.custom_id === `paneladmin_sonidos_evento_logro_elegir_${s.id}`)).toBeTruthy();
        const asignado = await cerrar(`paneladmin_sonidos_evento_logro_elegir_${s.id}`, { guildId: g });
        expect(texto(asignado.payload)).toContain("✅ **Fanfarria** suena con «🏆 Logro desbloqueado».");
        expect(eventos.asociados(g)).toEqual([{ evento: "logro", sonidoId: s.id, nombre: "Fanfarria" }]);
        const quitado = await cerrar("paneladmin_sonidos_evento_quitar_logro", { guildId: g });
        expect(eventos.asociados(g)).toEqual([]);
        expect(botones(quitado.payload).find((b) => b.custom_id === "paneladmin_sonidos_evento_quitar_logro").disabled).toBe(true);

        const missing = await cerrar("paneladmin_sonidos_evento_logro_elegir_999999", { guildId: g });
        expect(titulo(missing.payload)).toBe("❌ Ese sonido ya no existe");
        const intervalo = await modal("paneladmin_sonidos_modal_intervalo", { minutos: "15" }, [], { guildId: g });
        expect(titulo(intervalo.payload)).toBe("✅ Intervalo guardado");
        expect(texto(intervalo.payload)).toContain("**15** min");
        const mal = await modal("paneladmin_sonidos_modal_intervalo", { minutos: "x" }, [], { guildId: g });
        expect(titulo(mal.payload)).toBe("❌ Intervalo no válido");
    });

    test("ranking en V2 con vuelta; ajustes con horario, de fuera y XP en modales V2", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Famoso");
        ajustes.contar(s.id);
        const ranking = await cerrar("paneladmin_sonidos_ranking", { guildId: g });
        expect(texto(ranking.payload)).toContain("**1.** Famoso — 1 vez");
        expect(botones(ranking.payload).find((b) => b.custom_id === "paneladmin_sonidos_home")).toBeTruthy();

        const horario = await modal("paneladmin_sonidos_modal_horario", { desde: "22:00", hasta: "08:00", apagado: "0" }, [], {
            guildId: g,
        });
        expect(titulo(horario.payload)).toBe("✅ Horario de silencio guardado");
        expect(texto(horario.payload)).toContain("de **22:00** a **08:00**");
        expect(botones(horario.payload).find((b) => b.custom_id === "paneladmin_sonidos_ajustes")).toBeTruthy();
        const horarioMal = await modal("paneladmin_sonidos_modal_horario", { desde: "99:00", hasta: "08:00" }, [], { guildId: g });
        expect(titulo(horarioMal.payload)).toBe("❌ Horario no válido");
        expect(texto(horarioMal.payload)).toMatch(/HH:MM/);

        const fuera = await modal("paneladmin_sonidos_modal_fuera", { apagado: "1" }, [], { guildId: g });
        expect(titulo(fuera.payload)).toBe("✅ Sonidos de fuera guardados");
        expect(texto(fuera.payload)).toContain("desactivados");
        expect(guildSettings.getSettings(g).sonidos.directo_apagado).toBe(true);

        const xp = await modal("paneladmin_sonidos_modal_xp", { xp: "10", espera: "60", autor: "5" }, [], { guildId: g });
        expect(titulo(xp.payload)).toBe("✅ XP de los sonidos guardada");
        expect(guildSettings.getSettings(g).sonidos.xp).toBe(10);
        const xpMal = await modal("paneladmin_sonidos_modal_xp", { xp: "9999", espera: "60", autor: "5" }, [], { guildId: g });
        expect(titulo(xpMal.payload)).toBe("❌ XP no válida");
    });
});

describe("📥 Propuestas", () => {
    const proponer = (g, nombre, userId = "u1", extra) => propuestas.proponer(g, { nombre, userId, archivo: archivo(extra) });

    test("0 propuestas: lista V2 con aviso y sin filas", async () => {
        const g = nuevoServidor();
        const { payload } = await cerrar("paneladmin_sonidos_prop", { guildId: g });
        expect(texto(payload)).toContain("No hay ninguno pendiente.");
        expect(selects(payload)).toHaveLength(0);
    });

    test("detalle por filas; aprobar repinta con aviso, avisa por DM y repetir lo da por resuelto", async () => {
        const g = nuevoServidor();
        const { propuesta } = await proponer(g, "Risa");
        const lista = await cerrar("paneladmin_sonidos_prop", { guildId: g });
        expect(texto(lista.payload)).toContain("Risa");
        expect(botones(lista.payload).find((b) => b.custom_id === `paneladmin_sonidos_prop_ver_${propuesta.id}`).label).toBe("Revisar ▸");
        const detalle = await cerrar(`paneladmin_sonidos_prop_ver_${propuesta.id}`, { guildId: g });
        expect(ids(detalle.payload)).toEqual(
            expect.arrayContaining([
                `paneladmin_sonidos_prop_oir_${propuesta.id}`,
                `paneladmin_sonidos_prop_ok_${propuesta.id}`,
                `paneladmin_sonidos_prop_no_${propuesta.id}`,
                "paneladmin_sonidos_prop",
            ]),
        );
        const ok = await cerrar(`paneladmin_sonidos_prop_ok_${propuesta.id}`, { guildId: g });
        expect(texto(ok.payload)).toContain("Risa** ya sale en /sonidos.");
        expect(sonidos.listar(g).map((s) => s.nombre)).toEqual(["Risa"]);
        expect(ok.i.client.users.fetch).toHaveBeenCalledWith("u1");
        const otraVez = await cerrar(`paneladmin_sonidos_prop_ok_${propuesta.id}`, { guildId: g });
        expect(titulo(otraVez.payload)).toBe("❌ Esa propuesta ya no está pendiente");
        expect(texto(otraVez.payload)).toContain("ya se haya aprobado o rechazado");
        expect(otraVez.i.client.users.fetch).not.toHaveBeenCalled();
    });

    test("rechazar y propuesta ya resuelta al abrir su fila o el desplegable de antes", async () => {
        const g = nuevoServidor();
        const { propuesta } = await proponer(g, "Mala");
        const no = await cerrar(`paneladmin_sonidos_prop_no_${propuesta.id}`, { guildId: g });
        expect(texto(no.payload)).toContain("Rechazado **Mala**");
        expect(propuestas.listar(g)).toEqual([]);
        const fila = await cerrar(`paneladmin_sonidos_prop_ver_${propuesta.id}`, { guildId: g });
        expect(titulo(fila.payload)).toBe("❌ Esa propuesta ya no está pendiente");
        const viejo = await elegir("paneladmin_sonidos_prop_select", [String(propuesta.id)], { guildId: g });
        comprobarV2(viejo.payload, "desplegable viejo de propuestas");
        expect(titulo(viejo.payload)).toBe("❌ Esa propuesta ya no está pendiente");
    });

    test("escuchar adjunta el fichero sin editar; si falta el fichero avisa con título y detalle", async () => {
        const g = nuevoServidor();
        const { propuesta } = await proponer(g, "Audio");
        const i = interaccion({ customId: `paneladmin_sonidos_prop_oir_${propuesta.id}`, guildId: g });
        await paneladmin.handleButton(i.client, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        const reply = ultimo(i.reply);
        expect(reply.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(reply.files[0]).toBe(propuestas.rutaDe(propuesta));
        expect(reply.allowedMentions).toEqual({ parse: [] });

        fs.rmSync(propuestas.rutaDe(propuesta), { force: true });
        const sinFichero = await cerrar(`paneladmin_sonidos_prop_oir_${propuesta.id}`, { guildId: g });
        expect(titulo(sinFichero.payload)).toBe("❌ No se pudo escuchar la propuesta");
        expect(texto(sinFichero.payload)).toContain("No encuentro su archivo");
        const aprobarSinFichero = await cerrar(`paneladmin_sonidos_prop_ok_${propuesta.id}`, { guildId: g });
        expect(titulo(aprobarSinFichero.payload)).toBe("❌ No se pudo aprobar la propuesta");
        expect(texto(aprobarSinFichero.payload)).toContain("No encuentro su archivo");
    });

    test("25 propuestas con nombres largos se paginan en filas sin pasar los límites", async () => {
        const g = nuevoServidor();
        const insertar = db.prepare("INSERT INTO sonido_propuestas (guildId, userId, nombre, archivo, creado_en) VALUES (?, ?, ?, ?, ?)");
        for (let i = 0; i < 25; i++) {
            const nombre = (`Propuesta ${String(i).padStart(2, "0")} ` + "s".repeat(40)).slice(0, 32);
            insertar.run(g, `autor${i}`, nombre, `propuesta-${i}.mp3`, Date.now() + i);
        }
        const vistas = await recorrer("paneladmin_sonidos_prop", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = vistas.map(texto).join("\n");
        expect(todo).toContain("Propuesta 00");
        expect(todo).toContain("Propuesta 24");
        const revisar = vistas.flatMap((p) => ids(p)).filter((id) => /^paneladmin_sonidos_prop_ver_\d+$/.test(id));
        expect(new Set(revisar).size).toBe(25);
    });
});

describe("🧩 Mensajes anteriores, doble pulsación y permisos", () => {
    test("los ids de antes siguen funcionando en V2 y un mensaje V1 pasa a V2 al pulsarlo", async () => {
        const g = nuevoServidor();
        const s = await crearSonido(g, "Clasico");
        const viejo = { id: "msg-viejo-1367", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }], attachments: [] };
        for (const customId of [
            "paneladmin_sonidos_home",
            "paneladmin_sonidos_home_p_7",
            "paneladmin_sonidos_probar",
            "paneladmin_sonidos_eventos",
            "paneladmin_sonidos_ranking",
        ]) {
            const { payload } = await cerrar(customId, { guildId: g, message: viejo });
            expect(payload.content ?? null).toBeNull();
            expect(payload.embeds ?? []).toEqual([]);
        }
        jest.spyOn(presencia, "actual").mockReturnValue(null);
        const probar = interaccion({ customId: "paneladmin_sonidos_probar_select", guildId: g, values: [String(s.id)] });
        await paneladmin.handleStringSelect(probar.client, probar);
        expect(probar.deferUpdate).toHaveBeenCalledTimes(1);
        await new Promise((r) => setImmediate(r));
        expect(texto(ultimo(probar.followUp))).toMatch(/Entra en un canal de voz/);
        const editar = await elegir("paneladmin_sonidos_editar_select", [String(s.id)], { guildId: g });
        expect(texto(editar.payload)).toContain("Renombrar");
        const evento = await elegir("paneladmin_sonidos_evento_logro_select", [String(s.id)], { guildId: g });
        expect(eventos.asociados(g)).toEqual([{ evento: "logro", sonidoId: s.id, nombre: "Clasico" }]);
        expect(texto(evento.payload)).toContain("suena con «🏆 Logro desbloqueado»");
        const borrar = await elegir("paneladmin_sonidos_borrar_select", [String(s.id)], { guildId: g });
        expect(texto(borrar.payload)).toContain("Borrado **Clasico**");
    });

    test("pulsar dos veces seguidas deja dos pantallas V2 válidas", async () => {
        const g = nuevoServidor();
        await crearSonido(g, "Doble");
        for (const customId of [
            "paneladmin_sonidos_home",
            "paneladmin_sonidos_editar",
            "paneladmin_sonidos_eventos",
            "paneladmin_sonidos_prop",
        ]) {
            const a = await cerrar(customId, { guildId: g });
            const b = await cerrar(customId, { guildId: g });
            expect(texto(a.payload)).toBe(texto(b.payload));
        }
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = nuevoServidor();
        for (const customId of [
            "paneladmin_sonidos_home",
            "paneladmin_sonidos_subir",
            "paneladmin_sonidos_probar",
            "paneladmin_sonidos_editar",
            "paneladmin_sonidos_borrar",
            "paneladmin_sonidos_eventos",
            "paneladmin_sonidos_ranking",
            "paneladmin_sonidos_prop",
            "paneladmin_sonidos_ajustes",
            "paneladmin_sonidos_probar_1",
            "paneladmin_sonidos_borrar_1",
            "paneladmin_sonidos_prop_ver_1",
            "paneladmin_sonidos_prop_ok_1",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        for (const customId of ["paneladmin_sonidos_probar_select", "paneladmin_sonidos_borrar_select", "paneladmin_sonidos_prop_select"]) {
            const i = interaccion({ customId, guildId: g, admin: false, values: ["1"] });
            await paneladmin.handleStringSelect(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
        }
        const m = interaccion({ customId: "paneladmin_sonidos_modal_volumen_1", guildId: g, admin: false });
        await paneladmin.handleModal(m.client, m);
        expect(ultimo(m.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
    });
});
