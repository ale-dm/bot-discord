// 🩺 Panel admin (#1365): diagnóstico, TTCL, latencias y alertas en Components V2. Diagnóstico por secciones
// (servidor, externos y ajustes) con su color e icono por estado y el selector de nivel de log en su fila; TTCL y
// latencias en bloques legibles; alertas por filas, cada categoría con su botón y vista previa del resumen. Conserva
// permisos, ids, auditoría y reglas; cubre base de datos con error, último error muy largo, Gemini/OpenCode caídos,
// resumen vacío, cuatro categorías, doble pulsación y Discord que no deja editar.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const logger = require("../src/core/logger");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const alertas = require("../src/systems/alertas");
const repo = require("../src/repositorios/sistema");
const resumenAdmin = require("../src/systems/resumenAdmin");
const gemini = require("../src/services/duende/gemini");
const opencode = require("../src/services/llm/opencode");
const latencias = require("../src/core/latencias");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas, titulo } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1365-${++n}`;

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

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "",
        getSelectedChannels: () => new Map(),
        getSelectedRoles: () => new Map(),
        getSelectedUsers: () => new Map(),
        getStringSelectValues: () => null,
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
            contextMenus: new Map(),
            guilds: { cache: new Map() },
            users: { fetch: async () => ({ send: async () => {} }) },
        },
        message: { id: "msg-1365", flags: FLAG_V2, attachments: [], components: [] },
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

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    latencias.reiniciar();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("🩺 Diagnóstico", () => {
    test("V2 en secciones (servidor, externos y ajustes) con el selector de nivel de log en su fila y todos los ids", async () => {
        const g = nuevoServidor();
        const { payload } = await cerrar("paneladmin_sis_home", { guildId: g });
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("### 🖥️ Servidor");
        expect(t).toContain("### 🌐 Externos");
        expect(t).toContain("### ⚙️ Ajustes");
        for (const campo of [
            "Uptime",
            "Memoria RSS",
            "Comandos cargados",
            "DB",
            "Usuarios banco",
            "Guilds conectadas",
            "Logs",
            "Último error",
        ]) {
            expect(t).toContain(`**${campo}**`);
        }
        expect(t).toContain("**Gemini (desde el arranque)**");
        expect(t).toContain("**Odds API**");
        expect(t).toContain("**🛠️ Mantenimiento**");
        expect(t).toContain("**Alertas por DM**");
        expect(t).toContain("**Duende**");
        expect(t).toContain("**Cripto**");
        expect(t).toContain("**Tienda**");
        expect(t).toContain("**Logros**");
        // Los datos cortos van en una línea; el último error, debajo de su nombre.
        expect(t).toMatch(/\*\*Uptime\*\* \d+h \d+m \d+s/);
        expect(t).toContain("**DB** ✅ OK");
        expect(t).toContain("**Último error**\n");
        expect(t).not.toContain("**Uptime**\n");
        for (const grupo of ["📈 Datos", "🧪 Pruebas", "🗄️ Programado"]) expect(t).toContain(grupo);
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_sis_log",
                "paneladmin_sis_home",
                "paneladmin_sis_ttcl",
                "paneladmin_sis_alertas",
                "paneladmin_sis_gemini",
                "paneladmin_sis_voz",
                "paneladmin_sis_latencias",
                "paneladmin_sis_copias",
                "paneladmin_sis_tareas",
                "paneladmin_sis_msgs",
                "paneladmin_home",
            ]),
        );
        const sel = selects(payload).find((s) => s.custom_id === "paneladmin_sis_log");
        expect(sel.placeholder).toMatch(/^Nivel de log: /);
        expect(sel.options.map((o) => o.value)).toEqual(["debug", "info", "warn", "error"]);
        expect(sel.options.find((o) => o.default).value).toBe(logger.getLogStats().level);
        const filaSel = filas(payload).find((f) => f.components.some((c) => c.custom_id === "paneladmin_sis_log"));
        expect(filaSel.components).toHaveLength(1);
        expect(
            filas(payload)
                .at(-1)
                .components.map((c) => c.label),
        ).toEqual(["🔄 Refrescar", "◀ Panel principal"]);
    });

    test("base de datos con error: color rojo, icono y detalle del error sin pasarse de límites", async () => {
        const g = nuevoServidor();
        jest.spyOn(repo, "usuariosDelBanco").mockImplementation(() => {
            throw new Error("database disk image is malformed");
        });
        const { payload } = await cerrar("paneladmin_sis_home", { guildId: g });
        const t = texto(payload);
        expect(t).toContain("### 🖥️ Servidor · ❌");
        expect(t).toContain("**DB** ❌ ERROR: database disk image is malformed");
        expect(t).toContain("**Usuarios banco** 0");
        expect(payload.components[0].toJSON().accent_color).toBe(0xe74c3c);
    });

    test("último error muy largo: se recorta y cabe en los límites de V2", async () => {
        const g = nuevoServidor();
        jest.spyOn(logger, "getLogStats").mockReturnValue({
            level: "info",
            consoleLevel: "off",
            error: 3,
            warn: 5,
            lastError: { at: Date.now(), scope: "Casino", message: `${"x".repeat(5000)} final-que-no-cabe` },
        });
        const vistas = await recorrer("paneladmin_sis_home", { guildId: g });
        const todo = vistas.map(texto).join("\n");
        expect(todo).toContain("### 🖥️ Servidor · ⚠️");
        expect(todo).toContain("**Último error (1/2)**\n❌");
        expect(todo).toContain("xxxx");
        expect(todo).not.toContain("final-que-no-cabe");
    });

    test("con ajustes largos se pagina sin perder datos y conserva los botones de página", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "logros.disabled_categories", "categoria-muy-larga,".repeat(160));
        guildSettings.setSetting(g, "duende.model", `modelo-${"m".repeat(300)}`);
        const vistas = await recorrer("paneladmin_sis_home", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = vistas.map(texto).join("\n");
        expect(todo).toContain("categoria-muy-larga");
        expect(todo).toContain(`modelo-${"m".repeat(50)}`);
        expect(todo).toMatch(/Página 1\/\d+/);
        expect(ids(vistas[0])).toEqual(expect.arrayContaining(["paneladmin_sis_home_p_-1", "paneladmin_sis_home_p_1"]));
        const nivelAntes = logger.getLogStats().level;
        try {
            const conAviso = await elegir("paneladmin_sis_log", ["warn"], { guildId: g });
            comprobarV2(conAviso.payload, "diagnóstico largo con paginación y aviso");
            expect(texto(conAviso.payload)).toContain("✅ Nivel de log: **warn**");
            expect(texto(conAviso.payload)).toMatch(/Página 1\/\d+/);
            expect(texto(conAviso.payload)).toContain("📈 Datos");
        } finally {
            logger.setLogLevel(nivelAntes);
        }
    });

    test("nivel de log: cambia en caliente, audita una vez y repinta con aviso; dos veces seguidas", async () => {
        const g = nuevoServidor();
        const antes = logger.getLogStats().level;
        try {
            const a = await elegir("paneladmin_sis_log", ["warn"], { guildId: g });
            comprobarV2(a.payload, "nivel warn");
            expect(logger.getLogStats().level).toBe("warn");
            expect(texto(a.payload)).toContain("✅ Nivel de log: **warn**");
            expect(
                selects(a.payload)
                    .find((s) => s.custom_id === "paneladmin_sis_log")
                    .options.find((o) => o.default).value,
            ).toBe("warn");
            const b = await elegir("paneladmin_sis_log", ["error"], { guildId: g });
            comprobarV2(b.payload, "nivel error");
            expect(logger.getLogStats().level).toBe("error");
            expect(texto(b.payload)).toContain("✅ Nivel de log: **error**");
            expect(auditoria(g, "logs.level")).toBe(2);
        } finally {
            logger.setLogLevel(antes);
        }
    });

    test("pulsar dos veces seguidas Refrescar deja dos pantallas V2 válidas", async () => {
        const g = nuevoServidor();
        const a = await cerrar("paneladmin_sis_home", { guildId: g });
        const b = await cerrar("paneladmin_sis_home", { guildId: g });
        expect(texto(a.payload)).toContain("### 🖥️ Servidor");
        expect(texto(b.payload)).toContain("### 🖥️ Servidor");
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = nuevoServidor();
        const { i } = await pulsar("paneladmin_sis_home", { guildId: g, admin: false });
        expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        const sel = await elegir("paneladmin_sis_log", ["warn"], { guildId: g, admin: false });
        expect(sel.i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
    });

    test("si Discord no deja editar, la pantalla se abre en un privado V2", async () => {
        const g = nuevoServidor();
        const i = interaccion({
            customId: "paneladmin_sis_home",
            guildId: g,
            editReply: jest.fn(async () => {
                throw new Error("Cannot edit message");
            }),
        });
        await paneladmin.handleButton(i.client, i);
        const payload = ultimo(i.followUp);
        expect(payload).toBeDefined();
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(payload)).toContain("### 🖥️ Servidor");
        expect(texto(payload)).not.toContain("Error al procesar");
    });
});

describe("💎 TTCL y ⏱️ latencias", () => {
    test("TTCL en bloques legibles con su vuelta a Sistema", async () => {
        const { payload } = await cerrar("paneladmin_sis_ttcl");
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("💰 Mercado");
        for (const campo of [
            "Precio actual",
            "Pool",
            "Puntos gráfica",
            "Último registro",
            "En carteras",
            "TTCL en carteras",
            "Holders",
            "Próxima actualización",
        ]) {
            expect(t).toContain(`**${campo}**`);
        }
        expect(ids(payload)).toEqual(expect.arrayContaining(["paneladmin_sis_home"]));
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_sis_home").label).toBe("◀ Sistema");
    });

    test("latencias: tabla en bloque, bucle y botones de refrescar y volver", async () => {
        latencias.registrar("tarea", "Backup de la BD", 120);
        const { payload } = await cerrar("paneladmin_sis_latencias");
        const t = texto(payload);
        expect(t).toContain("tarea:Backup de la BD");
        expect(t).toContain("p95 ms");
        expect(t).toMatch(/```[\s\S]*tarea:Backup de la BD[\s\S]*```/);
        expect(t).toContain("Event loop");
        expect(ids(payload)).toEqual(expect.arrayContaining(["paneladmin_sis_latencias", "paneladmin_sis_home"]));
    });
});

describe("🔔 Alertas", () => {
    function conAlertas(g) {
        guildSettings.setManySettings(g, { "alertas.enabled": true, "alertas.admin_ids": "", "alertas.canal": "" });
        return g;
    }

    test("V2 con una fila por cosa, cada categoría con su botón y la vista previa del resumen", async () => {
        const g = conAlertas(nuevoServidor());
        const { payload } = await cerrar("paneladmin_sis_alertas", { guildId: g });
        const t = texto(payload);
        expect(payload.files[0].name).toMatch(/^paneladmin-sistema-/);
        expect(t).toContain("**Estado** Activas");
        expect(t).toContain(`**A quién** el dueño del servidor (<@${servidor(g).ownerId}>)`);
        expect(t).toContain("**Canal de respaldo** Sin canal");
        expect(t).toContain("**Últimas enviadas**");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_sis_alertas_editar",
                "paneladmin_sis_alertas_probar",
                "paneladmin_sis_resumen",
                "paneladmin_sis_home",
                ...Object.keys(alertas.CATEGORIAS).map((c) => `paneladmin_sis_alertas_tipo_${c}`),
            ]),
        );
        // Una fila con título, frase corta y botón para cada acción y para cada categoría.
        expect(t).toContain("⚙️ Configuración");
        expect(t).toContain("Activa o desactiva las alertas");
        expect(t).toContain("📨 Prueba");
        expect(t).toContain("Manda una alerta ahora");
        expect(t).toContain("📊 Resumen semanal");
        expect(t).toContain("Vista previa de lo que llegará");
        for (const [accion, etiqueta] of [
            ["paneladmin_sis_alertas_editar", "✏️ Configurar"],
            ["paneladmin_sis_alertas_probar", "📨 Probar"],
            ["paneladmin_sis_resumen", "📊 Resumen semanal"],
        ]) {
            expect(botones(payload).find((b) => b.custom_id === accion).label).toBe(etiqueta);
        }
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_sis_alertas_tipo_error").label).toBe("🔕 Silenciar");
        expect(Object.keys(alertas.CATEGORIAS)).toHaveLength(4);
    });

    test("alternar una categoría dos veces seguidas deja el ajuste como estaba y audita dos veces", async () => {
        const g = conAlertas(nuevoServidor());
        const antes = guildSettings.getSettings(g).alertas.tipos;
        const a = await cerrar("paneladmin_sis_alertas_tipo_odds", { guildId: g });
        expect(guildSettings.getSettings(g).alertas.tipos).not.toContain("odds");
        expect(texto(a.payload)).toContain("📈 Créditos de la Odds API");
        expect(botones(a.payload).find((b) => b.custom_id === "paneladmin_sis_alertas_tipo_odds").label).toBe("🔔 Activar");
        const b = await cerrar("paneladmin_sis_alertas_tipo_odds", { guildId: g });
        expect(new Set(guildSettings.getSettings(g).alertas.tipos.split(","))).toEqual(new Set(antes.split(",")));
        expect(botones(b.payload).find((b) => b.custom_id === "paneladmin_sis_alertas_tipo_odds").label).toBe("🔕 Silenciar");
        expect(auditoria(g, "alertas.categorias")).toBe(2);
    });

    test("📨 Probar avisa en V2 de las enviadas, de las que faltan y si no hay a quién", async () => {
        const g = conAlertas(nuevoServidor());
        jest.spyOn(alertas, "probar").mockResolvedValueOnce(2);
        jest.spyOn(alertas, "destinatarios").mockReturnValue(["1", "2"]);
        const ok = await cerrar("paneladmin_sis_alertas_probar", { guildId: g });
        expect(titulo(ok.payload)).toBe("✅ Alerta de prueba enviada");
        expect(texto(ok.payload)).toContain("enviada a 2 de 2");

        jest.spyOn(alertas, "probar").mockResolvedValueOnce(1);
        jest.spyOn(alertas, "destinatarios").mockReturnValue(["1", "2"]);
        const parcial = await cerrar("paneladmin_sis_alertas_probar", { guildId: g });
        expect(titulo(parcial.payload)).toBe("⚠️ Alerta de prueba enviada a algunos");
        expect(texto(parcial.payload)).toContain("DMs cerrados");

        jest.spyOn(alertas, "destinatarios").mockReturnValue([]);
        const ninguna = await cerrar("paneladmin_sis_alertas_probar", { guildId: g });
        expect(titulo(ninguna.payload)).toBe("❌ No hay a quién enviar");
    });

    test("si el envío de la prueba falla, título corto y el detalle del error", async () => {
        const g = conAlertas(nuevoServidor());
        jest.spyOn(alertas, "probar").mockRejectedValueOnce(new Error(`fallo de transporte ${"x".repeat(3000)}`));
        const { payload } = await cerrar("paneladmin_sis_alertas_probar", { guildId: g });
        expect(titulo(payload)).toBe("❌ No se pudo enviar la alerta de prueba");
        expect(texto(payload)).toContain("fallo de transporte");
    });

    test("📊 Resumen semanal con la semana vacía sale en V2 y cabe en los límites", async () => {
        const g = conAlertas(nuevoServidor());
        const ahora = Date.now();
        jest.spyOn(resumenAdmin, "construir").mockReturnValue({
            ahora,
            desde: ahora - 7 * 86400 * 1000,
            dias: 7,
            e: { total: 0, lista: [], principioPerdido: false },
            c: { total: 0, lista: [], principioPerdido: false },
            g: {
                llamadas: 0,
                errores: 0,
                cuotaAgotada: 0,
                tokensEntrada: 0,
                tokensSalida: 0,
                desdeArranque: true,
                arranque: ahora,
            },
            odds: { restantes: null },
            creditosAviso: 50,
        });
        const i = interaccion({ customId: "paneladmin_sis_resumen", guildId: g });
        await paneladmin.handleButton(i.client, i);
        const payload = respuestaDe(i);
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content ?? null).toBeNull();
        expect(payload.embeds ?? []).toEqual([]);
        const cuenta = contarLimites(payload);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        expect(texto(payload)).toContain("## 📊 Resumen semanal del bot");
        expect(texto(payload)).toContain("Ninguno. 🎉");
    });
});

describe("🤖 Probar IA", () => {
    const original = {
        OPENCODE_CHAT: process.env.OPENCODE_CHAT,
        OPENCODE_API_KEY: process.env.OPENCODE_API_KEY,
    };
    afterEach(() => {
        for (const [k, v] of Object.entries(original)) {
            if (v === undefined) delete process.env[k];
            else process.env[k] = v;
        }
    });

    test("Gemini correcto: V2 con título corto, detalle y vuelta a Sistema", async () => {
        jest.spyOn(gemini, "comprobarModelo").mockResolvedValue({ ok: true, modelo: "gemini-bueno", ms: 12 });
        const { payload } = await cerrar("paneladmin_sis_gemini");
        expect(titulo(payload)).toBe("✅ Gemini responde");
        expect(texto(payload)).toContain("✅ **gemini-bueno** funciona y usa las herramientas (12 ms).");
        expect(ids(payload)).toContain("paneladmin_sis_home");
    });

    test("Gemini sin modelo, sin herramientas o caído: título corto y motivo debajo", async () => {
        jest.spyOn(gemini, "comprobarModelo").mockResolvedValueOnce({
            ok: false,
            existe: false,
            modelo: "gemini-viejo",
            motivo: "El modelo gemini-viejo no existe o ya no está disponible.",
        });
        const noExiste = await cerrar("paneladmin_sis_gemini");
        expect(titulo(noExiste.payload)).toBe("❌ El modelo de Gemini no existe");
        expect(texto(noExiste.payload)).toContain("El modelo gemini-viejo no existe");

        jest.spyOn(gemini, "comprobarModelo").mockResolvedValueOnce({
            ok: false,
            existe: true,
            usaHerramientas: false,
            motivo: "gemini-lite responde, pero no ha usado la herramienta de prueba",
        });
        const sinHerramienta = await cerrar("paneladmin_sis_gemini");
        expect(titulo(sinHerramienta.payload)).toBe("⚠️ Gemini no pasó la prueba");
        expect(texto(sinHerramienta.payload)).toContain("no ha usado la herramienta de prueba");

        jest.spyOn(gemini, "comprobarModelo").mockResolvedValueOnce({
            ok: false,
            existe: true,
            error: true,
            motivo: "Gemini respondió con un error: timeout",
        });
        const error = await cerrar("paneladmin_sis_gemini");
        expect(titulo(error.payload)).toBe("❌ Gemini no responde");
        expect(texto(error.payload)).toContain("timeout");

        jest.spyOn(gemini, "comprobarModelo").mockRejectedValueOnce(new Error(`sin red ${"z".repeat(4000)}`));
        const lanza = await cerrar("paneladmin_sis_gemini");
        expect(titulo(lanza.payload)).toBe("❌ Gemini no responde");
        expect(texto(lanza.payload)).toContain("sin red");
    });

    test("OpenCode caído o sin responder: título corto y detalle recortado", async () => {
        process.env.OPENCODE_CHAT = "1";
        process.env.OPENCODE_API_KEY = "clave-oc";
        jest.spyOn(opencode, "generarTexto").mockRejectedValueOnce(new Error(`ECONNREFUSED ${"y".repeat(4000)}`));
        const { payload } = await cerrar("paneladmin_sis_gemini");
        expect(titulo(payload)).toBe("❌ OpenCode no responde");
        expect(texto(payload)).toContain("Mientras tanto, el Duende tira de Gemini.");
        expect(texto(payload)).toContain("ECONNREFUSED");
    });
});
