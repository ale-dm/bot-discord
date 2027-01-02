// ⚙️ Panel admin (#1353): Config Global por filas en Components V2 (una fila por apartado con su botón, mantenimiento
// siempre visible y paginado por presupuesto), Eventos por filas con su estado y el arreglo de `paginaDeListaPorTexto`
// para medir textos además de números. Mismos ids, permisos, reglas, auditoría y guardado.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const { paginarFilasAdmin, paginaDeItemAdmin, textoFilaAdmin } = require("../src/adminPanel/pantallaAdmin");
const { PAGINAS_CONFIG, SELECTOR_IR, entradasConfig } = require("../src/adminPanel/settings/vistas");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1353-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

// Lunes 19/10/2026 a las 00:30 en Madrid (dentro de una happy hour de 22 a 1 que cruza la medianoche).
const MADRUGADA_CRUZANDO = Date.UTC(2026, 9, 18, 22, 30);
// Miércoles 14/10/2026 a las 12:00 en Madrid (fuera de 22 a 1).
const MEDIODIA = Date.UTC(2026, 9, 14, 10);
// Sábado 17/10/2026 a las 12:00 en Madrid (fin de semana del casino).
const SABADO = Date.UTC(2026, 9, 17, 10);

const DESTINOS_CONFIG = [
    "paneladmin_cfg_duende",
    "paneladmin_cfg_cripto",
    "paneladmin_cfg_casino",
    "paneladmin_cfg_tienda",
    "paneladmin_cfg_acl",
    "paneladmin_cfg_logros",
    "paneladmin_impuestos_home",
    "paneladmin_semanal_home",
    "paneladmin_cfg_eventos",
    "paneladmin_com_home",
    "paneladmin_cfg_economia",
    "paneladmin_cfg_autoroles",
    "paneladmin_cfg_sorteos",
    "paneladmin_rtemp_home",
    "paneladmin_stats_home",
    "paneladmin_mod_home",
    "paneladmin_cal_home",
    "paneladmin_elec_home",
];

function servidor(guildId, nombre = "Bosque Encantado") {
    return {
        id: guildId,
        name: nombre,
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
        message: { id: "msg-1353", flags: FLAG_V2, attachments: [], components: [] },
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

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    expect(Array.isArray(payload.attachments)).toBe(true);
    expect(payload.attachments).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(lista.length).toBeGreaterThan(0);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const f of filas(payload)) expect(f.components.length).toBeLessThanOrEqual(5);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.followUp) || ultimo(i.reply);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

async function elegirEnSelector(valor, extra = {}) {
    const i = interaccion({ customId: SELECTOR_IR, values: [valor], ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.followUp) || ultimo(i.reply);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

async function paginasConfig(extra = {}) {
    const vistas = [];
    let id = "paneladmin_cfg_home";
    for (let pagina = 0; pagina < 20 && id; pagina++) {
        const payload = await pulsar(id, extra);
        vistas.push(payload);
        id = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id || null;
        if (id) expect(id.startsWith(PAGINAS_CONFIG)).toBe(true);
    }
    return vistas;
}

const auditoria = (guildId, familia) =>
    db
        .prepare("SELECT action FROM admin_audit WHERE guildId = ? AND action LIKE ? ORDER BY id")
        .all(guildId, `${familia}%`)
        .map((r) => r.action);

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("paginarFilasAdmin con textos y números", () => {
    test("mide la longitud cuando textoDe devuelve texto y sigue admitiendo números", () => {
        const items = Array.from({ length: 6 }, (_, i) => ({ titulo: `Fila ${i}`, resumen: "x".repeat(100) }));
        const opciones = { tamano: 8, presupuesto: 250, textoDe: textoFilaAdmin };
        const primera = paginarFilasAdmin(items, 0, opciones);
        expect(primera.items.map((x) => x.titulo)).toEqual(["Fila 0", "Fila 1"]);
        expect(primera).toMatchObject({ pagina: 0, paginas: 3, desde: 1, hasta: 2 });
        expect(paginarFilasAdmin(items, 2, opciones).items.map((x) => x.titulo)).toEqual(["Fila 4", "Fila 5"]);
        expect(paginaDeItemAdmin(items, (x) => x.titulo === "Fila 4", opciones)).toBe(2);

        const numerico = paginarFilasAdmin(items, 0, { tamano: 8, presupuesto: 250, textoDe: () => 100 });
        expect(numerico.items).toHaveLength(2);
    });
});

describe("Config Global por filas", () => {
    test("sale en V2 con cabecera dibujada, mantenimiento fijo, una fila por apartado y paginación", async () => {
        const g = nuevoServidor();
        const vistas = await paginasConfig({ guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const primera = vistas[0];
        expect(primera.files).toHaveLength(1);
        expect(primera.files[0].name).toMatch(/^paneladmin-config-[0-9a-f]+\.png$/);
        const t = texto(primera);
        expect(t).toContain("Sección abierta");
        expect(t).toContain("### 🛠️ Mantenimiento");
        expect(t).toContain("Inactivo · el bot funciona con normalidad");
        expect(t).toContain("### 🤖 Duende IA");
        expect(ids(primera)).toEqual(
            expect.arrayContaining([
                "paneladmin_home",
                "paneladmin_cfg_mantenimiento",
                "paneladmin_cfg_mantenimiento_msg",
                "paneladmin_cfg_home",
                `${PAGINAS_CONFIG}1`,
            ]),
        );
        expect(botones(primera).find((b) => b.custom_id === "paneladmin_cfg_mantenimiento").label).toBe("🛠️ Modo mantenimiento");
        expect(botones(primera).filter((b) => b.label === "Abrir ▸")).toHaveLength(4);

        const todos = vistas.flatMap((p) => ids(p));
        const destinos = todos.filter((id) => DESTINOS_CONFIG.includes(id));
        expect(new Set(destinos)).toEqual(new Set(DESTINOS_CONFIG));
        expect(destinos).toHaveLength(DESTINOS_CONFIG.length);
        for (const p of vistas) {
            expect(texto(p)).toContain("### 🛠️ Mantenimiento");
            expect(botones(p).some((b) => b.label === "Abrir ▸")).toBe(true);
        }

        const fuera = await pulsar(`${PAGINAS_CONFIG}99`, { guildId: g });
        expect(ids(fuera)).toContain(DESTINOS_CONFIG.at(-1));
        const dosVeces = await pulsar(`${PAGINAS_CONFIG}1`, { guildId: g });
        expect(dosVeces.flags & FLAG_V2).toBe(FLAG_V2);
    });

    test("sin ajustes definidos se leen los valores por defecto y la pantalla no falla", async () => {
        const g = nuevoServidor();
        const todo = (await paginasConfig({ guildId: g })).map(texto).join("\n");
        expect(todo).toContain("Modelo: **default**");
        expect(todo).toContain("Reglas: **0**");
        expect(todo).toContain("Sin canal (no se publica)");
        expect(todo).toContain("Ninguno activo");
        expect(todo).toContain("Roles en el menú: **0**");
        expect(todo).toContain("Sorteos activos: **0**");
        expect(todo).toContain("Roles temporales activos: **0**");

        const eventos = await pulsar("paneladmin_cfg_eventos", { guildId: g });
        expect(texto(eventos)).toContain("### ⚡ Happy hour de XP\n-# Desactivada");
        expect(texto(eventos)).toContain("### 🎰 Fin de semana del casino\n-# Desactivado");
    });

    test("si falla el dibujo sale sin imagen pero con el título y las filas", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const payload = await pulsar("paneladmin_cfg_home");
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("## ⚙️ Configuración Global");
        expect(ids(payload)).toContain(DESTINOS_CONFIG[0]);
    });
});

describe("desplegable Ir a un apartado…", () => {
    test("está en todas las páginas con los 18 apartados en el mismo orden, etiquetas y emojis que las filas", async () => {
        const g = nuevoServidor();
        const entradas = entradasConfig(g);
        for (const p of await paginasConfig({ guildId: g })) {
            const selector = selects(p).find((s) => s.custom_id === SELECTOR_IR);
            expect(selector).toBeDefined();
            expect(selector.placeholder).toBe("Ir a un apartado…");
            expect(selector.options.map((o) => o.value)).toEqual(DESTINOS_CONFIG);
            expect(selector.options.map((o) => o.label)).toEqual(entradas.map((e) => e.titulo));
            expect(selector.options.find((o) => o.value === "paneladmin_cfg_duende").label).toBe("🤖 Duende IA");
            expect(selector.options.find((o) => o.value === "paneladmin_elec_home").label).toBe("🗳️ Elecciones");
        }
    });

    test("elegir Elecciones o Duende abre su pantalla igual que pulsar su botón", async () => {
        const g = nuevoServidor();
        const elecciones = await elegirEnSelector("paneladmin_elec_home", { guildId: g });
        expect(texto(elecciones)).toContain("Canal, rol y categoría");
        expect(texto(elecciones)).toContain("Duraciones");
        expect(ids(elecciones)).toEqual(expect.arrayContaining(["paneladmin_elec_abrir", "paneladmin_elec_canales"]));
        const eleccionesBoton = await pulsar("paneladmin_elec_home", { guildId: g });
        expect(texto(eleccionesBoton)).toContain("Canal, rol y categoría");
        expect(ids(eleccionesBoton)).toEqual(expect.arrayContaining(["paneladmin_elec_abrir", "paneladmin_elec_canales"]));

        const duende = await elegirEnSelector("paneladmin_cfg_duende", { guildId: g });
        expect(texto(duende)).toContain("Modelo");
        expect(ids(duende)).toEqual(expect.arrayContaining(["paneladmin_cfg_duende_edit", "paneladmin_cfg_home"]));
        const duendeBoton = await pulsar("paneladmin_cfg_duende", { guildId: g });
        expect(texto(duendeBoton)).toContain("Modelo");
    });

    test("un valor que no es de los 18 apartados no navega y repinta Config Global con aviso", async () => {
        const g = nuevoServidor();
        const p = await elegirEnSelector("paneladmin_bank_reset", { guildId: g });
        expect(texto(p)).toContain("❌ Ese apartado no existe.");
        expect(texto(p)).toContain("### ⚙️ Configuración global");
    });
});

describe("mantenimiento", () => {
    test("activo se ve claro, pulsar dos veces seguidas lo deja como estaba y audita igual", async () => {
        const g = nuevoServidor();
        const activo = await pulsar("paneladmin_cfg_mantenimiento", { guildId: g });
        expect(guildSettings.getSettings(g).mantenimiento.activo).toBe(true);
        const t = texto(activo);
        expect(t).toContain("### 🚨 Mantenimiento activo");
        expect(t).toContain("**ACTIVO** · solo los admins pueden usar el bot");
        expect(t).toContain("🚨 **Mantenimiento ACTIVO**");
        expect(botones(activo).find((b) => b.custom_id === "paneladmin_cfg_mantenimiento").label).toBe("✅ Terminar mantenimiento");
        expect(auditoria(g, "mantenimiento")).toEqual(["mantenimiento.activar"]);

        const apagado = await pulsar("paneladmin_cfg_mantenimiento", { guildId: g });
        expect(guildSettings.getSettings(g).mantenimiento.activo).toBe(false);
        expect(texto(apagado)).toContain("### 🛠️ Mantenimiento");
        expect(texto(apagado)).not.toContain("Mantenimiento ACTIVO");
        expect(botones(apagado).find((b) => b.custom_id === "paneladmin_cfg_mantenimiento").label).toBe("🛠️ Modo mantenimiento");
        expect(auditoria(g, "mantenimiento")).toEqual(["mantenimiento.activar", "mantenimiento.desactivar"]);
    });

    test("el mensaje de mantenimiento se guarda y el resultado sale en V2 con vuelta", async () => {
        const g = nuevoServidor();
        const i = interaccion({
            guildId: g,
            customId: "paneladmin_cfg_mantenimiento_modal",
            fields: { getTextInputValue: () => "Volvemos a las 18:00" },
        });
        await paneladmin.handleModal(i.client, i);
        expect(guildSettings.getSettings(g).mantenimiento.mensaje).toBe("Volvemos a las 18:00");
        const p = ultimo(i.editReply);
        comprobarV2(p);
        expect(texto(p)).toContain("✅ Mensaje de mantenimiento actualizado.");
        expect(texto(p)).toContain("Mensaje: Volvemos a las 18:00");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_home", "paneladmin_cfg_home"]));
        expect(auditoria(g, "mantenimiento.mensaje")).toBeTruthy();
    });
});

describe("Eventos por filas", () => {
    test("muestra el estado de cada evento y la happy hour que cruza la medianoche en marcha", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "eventos.xp_activo": 1,
            "eventos.xp_mult": 2,
            "eventos.xp_desde": 22,
            "eventos.xp_hasta": 1,
        });
        jest.spyOn(Date, "now").mockReturnValue(MADRUGADA_CRUZANDO);
        const eventos = await pulsar("paneladmin_cfg_eventos", { guildId: g });
        expect(eventos.files).toHaveLength(1);
        const t = texto(eventos);
        expect(t).toContain("### ⚡ Happy hour de XP");
        expect(t).toContain("Cada día de 22:00 a 01:00: XP **×2** · 🟢 **en marcha**");
        expect(t).toContain("### 🎰 Fin de semana del casino\n-# Desactivado");
        expect(ids(eventos)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_eventos_xp",
                "paneladmin_cfg_eventos_casino",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );

        const todo = (await paginasConfig({ guildId: g })).map(texto).join("\n");
        expect(todo).toContain("⚡ XP ×2 (22:00–01:00) · 🟢 en marcha");
    });

    test("activa pero fuera de su horario no se marca en marcha; el casino se marca en fin de semana", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "eventos.xp_activo": 1,
            "eventos.xp_mult": 3,
            "eventos.xp_desde": 22,
            "eventos.xp_hasta": 1,
            "eventos.casino_activo": 1,
            "eventos.casino_pct": 150,
        });
        jest.spyOn(Date, "now").mockReturnValue(MEDIODIA);
        const entreSemana = await pulsar("paneladmin_cfg_eventos", { guildId: g });
        expect(texto(entreSemana)).toContain("Cada día de 22:00 a 01:00: XP **×3**");
        expect(texto(entreSemana)).not.toContain("en marcha");

        Date.now.mockReturnValue(SABADO);
        const finde = await pulsar("paneladmin_cfg_eventos", { guildId: g });
        expect(texto(finde)).toContain("Sábado y domingo: premio neto de cada victoria al **150 %** · 🟢 **en marcha**");
        const config = (await paginasConfig({ guildId: g })).map(texto).join("\n");
        expect(config).toContain("🎰 150 % · 🟢 en marcha");
    });

    test("guardar eventos pinta el resultado en V2 con el estado nuevo y vuelta al panel", async () => {
        const g = nuevoServidor();
        jest.spyOn(Date, "now").mockReturnValue(SABADO);
        const i = interaccion({
            guildId: g,
            customId: "paneladmin_cfg_eventos_casino_modal",
            fields: {
                getTextInputValue: (id) => ({ pct: "200" })[id] ?? "",
                getRadioGroup: () => "1",
            },
        });
        await paneladmin.handleModal(i.client, i);
        expect(guildSettings.getSettings(g).eventos.casino).toEqual({ activo: true, pct: 200 });
        const p = ultimo(i.editReply);
        comprobarV2(p);
        expect(texto(p)).toContain("✅ Eventos actualizados.");
        expect(texto(p)).toContain("**200 %** · 🟢 **en marcha**");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_cfg_home", "paneladmin_home"]));
    });
});

describe("límites y permisos", () => {
    test("con textos largos, mantenimiento activo y todas las páginas cabe en 40 componentes y 4.000 caracteres", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "duende.model": "m".repeat(3000),
            "mantenimiento.activo": true,
            "mantenimiento.mensaje": "v".repeat(300),
            "clasificacion.canal": "123456789012345678",
            "clasificacion.premio": 999999,
        });
        const vistas = await paginasConfig({ guildId: g, guild: servidor(g, "Servidor con un nombre larguísimo ".repeat(10)) });
        const todo = vistas.flatMap((p) => ids(p));
        for (const id of DESTINOS_CONFIG) expect(todo).toContain(id);
        for (const p of vistas) {
            comprobarV2(p);
            expect(p.files).toHaveLength(1);
            expect(texto(p)).toContain("### 🚨 Mantenimiento activo");
        }
    });

    test("sin permiso de admin no se abren las páginas ni se ejecuta el mantenimiento ni navega el desplegable", async () => {
        const g = nuevoServidor();
        const selector = interaccion({
            customId: SELECTOR_IR,
            values: ["paneladmin_elec_home"],
            guildId: g,
            admin: false,
        });
        await paneladmin.handleStringSelect(selector.client, selector);
        expect(ultimo(selector.reply).content).toBe("No tienes permisos.");
        expect(selector.deferUpdate).not.toHaveBeenCalled();
        expect(selector.update).not.toHaveBeenCalled();
        expect(selector.editReply).not.toHaveBeenCalled();
        for (const id of ["paneladmin_cfg_home", `${PAGINAS_CONFIG}1`, "paneladmin_cfg_eventos", "paneladmin_cfg_mantenimiento"]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
        expect(guildSettings.getSettings(g).mantenimiento.activo).toBe(false);
    });
});
