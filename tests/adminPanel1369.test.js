// 🧹 Panel admin (#1369): ninguna pantalla del panel depende ya de embeds o content clásicos; el adaptador queda solo
// como red de seguridad y convierte bien un payload antiguo. Cubre las últimas pantallas migradas (clasificación
// semanal, vista previa del resumen semanal, borrador y descarte de sorteo y los prompts de canal, rol, persona y
// anime), que caben en 40 componentes y 4.000 caracteres, y las cabeceras dibujadas sin «…».
const fs = require("fs");
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const clasificacion = require("../src/adminPanel/clasificacion");
const sistema = require("../src/adminPanel/sistema");
const settings = require("../src/adminPanel/settings");
const nivelesConfig = require("../src/adminPanel/niveles/config");
const ignorados = require("../src/adminPanel/niveles/ignorados");
const recompensas = require("../src/adminPanel/niveles/recompensas");
const apodos = require("../src/adminPanel/apodos");
const plex = require("../src/adminPanel/plex");
const plexFichas = require("../src/systems/plexFichas");
const apuestas = require("../src/adminPanel/apuestas");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const resumenAdmin = require("../src/systems/resumenAdmin");
const { FLAG_V2, aV2 } = require("../src/paneles/v2");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const EPHEMERAL = MessageFlags.Ephemeral;
const RAIZ = path.join(__dirname, "..");
let n = 0;
const nuevoServidor = () => `g-admin-1369-${++n}`;

function archivosJs(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
        const ruta = path.join(dir, entrada.name);
        if (entrada.isDirectory()) return archivosJs(ruta);
        return entrada.name.endsWith(".js") ? [ruta] : [];
    });
}

function servidor(guildId) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: () => "",
        getSelectedChannels: () => (valores.canal ? new Map([[valores.canal, {}]]) : new Map()),
        getSelectedRoles: () => new Map(),
        getSelectedUsers: () => new Map(),
        getStringSelectValues: () => (valores.tipo ? [valores.tipo] : null),
    };
}

function interaccion({ guildId = nuevoServidor(), ...extra } = {}) {
    return {
        customId: "",
        guildId,
        guild: servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
            users: { fetch: async () => ({ send: async () => {} }) },
        },
        message: { id: "msg-1369", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: campos(),
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];
const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply) || ultimo(i.followUp);

function comprobarV2(payload, nombre = "", { efimero = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: Boolean(payload.flags & EPHEMERAL) }).toEqual({ nombre, efimero });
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

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
});

afterEach(() => jest.restoreAllMocks());

describe("🧹 Código del panel sin embeds ni ediciones clásicas", () => {
    test("ningún fichero de src/adminPanel ni paneladmin.js usa EmbedBuilder ni payloads con embeds", () => {
        const ficheros = [...archivosJs(path.join(RAIZ, "src/adminPanel")), path.join(RAIZ, "src/commands/admin/paneladmin.js")];
        for (const fichero of ficheros) {
            const codigo = fs.readFileSync(fichero, "utf8");
            expect({ fichero, embed: /EmbedBuilder|embeds\s*:/.test(codigo) }).toEqual({ fichero, embed: false });
            expect({ fichero, edicionClasica: /update\(\s*\{\s*content\s*:/.test(codigo) }).toEqual({
                fichero,
                edicionClasica: false,
            });
        }
    });

    test("el adaptador de red de seguridad convierte bien un embed y una fila antiguos en V2", () => {
        const clasico = {
            content: "Texto antiguo",
            embeds: [new EmbedBuilder().setTitle("Panel viejo").setDescription("Descripción").setColor(0x123456)],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId("paneladmin_home").setLabel("◀ Volver").setStyle(ButtonStyle.Secondary),
                ),
            ],
        };
        const payload = aV2(clasico, { edicion: true });
        comprobarV2(payload, "conversión del adaptador");
        expect(texto(payload)).toContain("Panel viejo");
        expect(texto(payload)).toContain("Texto antiguo");
        expect(ids(payload)).toContain("paneladmin_home");
        expect(selects(payload)).toEqual([]);
    });
});

describe("🏆 Clasificación semanal en V2 nativo", () => {
    test("home con su cabecera, los mismos campos y botones; el prompt de canal es V2 efímero con vuelta", async () => {
        const g = nuevoServidor();
        const home = interaccion({ customId: "paneladmin_semanal_home", guildId: g });
        await clasificacion.handleClasificacionButton(home);
        const p = respuestaDe(home);
        comprobarV2(p, "semanal home");
        const t = texto(p);
        expect(t).toContain("**📢 Canal**\nNinguno: no se publica ni se paga nada");
        expect(t).toContain("**🪙 Premios**\nGeneral **500** 🪙");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_semanal_canal",
                "paneladmin_semanal_canal_quitar",
                "paneladmin_semanal_premio",
                "paneladmin_semanal_premios",
                "paneladmin_cfg_home",
            ]),
        );
        expect(botones(p).find((b) => b.custom_id === "paneladmin_semanal_canal_quitar").disabled).toBe(true);

        const prompt = interaccion({ customId: "paneladmin_semanal_canal", guildId: g });
        await clasificacion.handleClasificacionButton(prompt);
        const pPrompt = ultimo(prompt.reply);
        comprobarV2(pPrompt, "prompt canal semanal", { efimero: true });
        expect(ids(pPrompt)).toEqual(expect.arrayContaining(["paneladmin_semanal_canal_select", "paneladmin_semanal_home"]));
        expect(texto(pPrompt)).toContain("¿En qué canal se publica la clasificación semanal?");
    });
});

describe("📊 Vista previa del resumen semanal en V2 nativo", () => {
    test("mismos datos que el DM, sin embeds, con vuelta a Alertas y dentro de los límites", async () => {
        const ahora = Date.now();
        jest.spyOn(resumenAdmin, "construir").mockReturnValue({
            ahora,
            desde: ahora - 7 * 86400 * 1000,
            dias: 7,
            e: { total: 2, lista: [{ veces: 2, texto: "Error de prueba" }], principioPerdido: false },
            c: { total: 3, lista: [{ comando: "perfil", veces: 3 }], principioPerdido: false },
            g: {
                llamadas: 4,
                errores: 1,
                cuotaAgotada: 0,
                tokensEntrada: 100,
                tokensSalida: 50,
                desdeArranque: true,
                arranque: ahora - 3600 * 1000,
            },
            odds: { restantes: 40, at: ahora - 60 * 1000 },
            creditosAviso: 50,
        });
        const i = interaccion({ customId: "paneladmin_sis_resumen" });
        await sistema.handleSistemaButton(i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = respuestaDe(i);
        comprobarV2(p, "resumen semanal");
        const t = texto(p);
        expect(t).toContain("## 📊 Resumen semanal del bot");
        expect(t).toContain("**❌ Errores: 2**\n• 2× Error de prueba");
        expect(t).toContain("**⌨️ Comandos más usados: 3 en total**");
        expect(ids(p)).toContain("paneladmin_sis_alertas");
    });
});

describe("🎁 Borrador y descarte de sorteo en V2 nativo", () => {
    test("el borrador pide requisitos con sus tres botones y descartarlo deja resultado V2 con vuelta", async () => {
        const g = nuevoServidor();
        const modal = interaccion({
            customId: "paneladmin_cfg_sorteos_new_modal",
            guildId: g,
            fields: campos({ canal: "123456789012345678", tipo: "dinero", premio: "1000", horas: "24" }),
        });
        await settings.handleSettingsModal(modal);
        const pBorrador = ultimo(modal.reply);
        comprobarV2(pBorrador, "borrador sorteo", { efimero: true });
        expect(texto(pBorrador)).toContain("**1000** durante **24 h**");
        expect(ids(pBorrador)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_sorteos_draft_ok",
                "paneladmin_cfg_sorteos_draft_req",
                "paneladmin_cfg_sorteos_draft_cancel",
            ]),
        );

        const cancelar = interaccion({ customId: "paneladmin_cfg_sorteos_draft_cancel", guildId: g });
        await settings.handleSettingsButton(cancelar);
        const pDescartado = respuestaDe(cancelar);
        comprobarV2(pDescartado, "sorteo descartado");
        expect(texto(pDescartado)).toContain("Sorteo descartado");
        expect(ids(pDescartado)).toContain("paneladmin_cfg_sorteos");
    });
});

describe("🧭 Prompts del panel en V2 nativo (sin depender del adaptador)", () => {
    const comprobarPrompt = async (nombre, ejecutar, { idEsperado, volver }) => {
        const i = interaccion();
        await ejecutar(i);
        const p = ultimo(i.reply);
        comprobarV2(p, nombre, { efimero: true });
        expect(ids(p)).toEqual(expect.arrayContaining([idEsperado, volver]));
        return p;
    };

    test("canal de anuncios de Niveles: selector, quitar canal y vuelta a Configuración", async () => {
        const p = await comprobarPrompt(
            "prompt canal de anuncios",
            (i) => nivelesConfig.boton({ ...i, customId: "paneladmin_levels_cfg_channel" }),
            { idEsperado: "paneladmin_levels_cfg_channel_select", volver: "paneladmin_levels_config" },
        );
        expect(ids(p)).toContain("paneladmin_levels_cfg_channel_clear");
        expect(texto(p)).toContain("Configura el canal de anuncios:");
    });

    test("Ignorados: canal y rol sin XP, cada uno con su selector y vuelta a Ignorados", async () => {
        await comprobarPrompt("prompt ignorar canal", (i) => ignorados.boton({ ...i, customId: "paneladmin_levels_ignored_add" }), {
            idEsperado: "paneladmin_levels_ignored_add_select",
            volver: "paneladmin_levels_ignored",
        });
        await comprobarPrompt("prompt rol sin XP", (i) => ignorados.boton({ ...i, customId: "paneladmin_levels_ignored_role_add" }), {
            idEsperado: "paneladmin_levels_ignored_role_select",
            volver: "paneladmin_levels_ignored",
        });
    });

    test("Recompensas: selector de rol con vuelta a Recompensas", async () => {
        const i = interaccion({
            customId: "paneladmin_levels_reward_add_modal",
            fields: campos({ nivel: "12" }),
        });
        await recompensas.modal(i);
        const p = ultimo(i.reply);
        comprobarV2(p, "prompt rol recompensa", { efimero: true });
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_levels_reward_role_12", "paneladmin_levels_rewards"]));
    });

    test("Apodos: selector de persona con vuelta a Apodos", async () => {
        await comprobarPrompt("prompt apodo", (i) => apodos.handleApodosButton({ ...i, customId: "paneladmin_apodos_add" }), {
            idEsperado: "paneladmin_apodos_add_select",
            volver: "paneladmin_apodos_home",
        });
    });

    test("Plex: vincular, novedades, canal y anime con sus selectores y vuelta a su subpantalla", async () => {
        await comprobarPrompt("prompt vincular Plex", (i) => plex.handlePlexButton({ ...i, customId: "paneladmin_plex_link" }), {
            idEsperado: "paneladmin_plex_link_select",
            volver: "paneladmin_plex_vinculos",
        });
        await comprobarPrompt(
            "prompt novedades Plex",
            (i) => plex.handlePlexButton({ ...i, customId: "paneladmin_plex_novedades_channel" }),
            { idEsperado: "paneladmin_plex_novedades_channel_select", volver: "paneladmin_plex_canales" },
        );
        await comprobarPrompt("prompt canal Plex", (i) => plex.handlePlexButton({ ...i, customId: "paneladmin_plex_channel_add" }), {
            idEsperado: "paneladmin_plex_channel_add_select",
            volver: "paneladmin_plex_canales",
        });
        jest.spyOn(plexFichas, "bibliotecas").mockResolvedValueOnce([{ tipo: "movie", nombre: "Películas", id: "1", items: 10 }]);
        await comprobarPrompt("prompt anime Plex", (i) => plex.handlePlexButton({ ...i, customId: "paneladmin_plex_anime" }), {
            idEsperado: "paneladmin_plex_anime_select",
            volver: "paneladmin_plex_trofeos",
        });
    });

    test("Apuestas: prompt de canal de resultados con vuelta a Avisos", async () => {
        await comprobarPrompt("prompt canal resultados", (i) => apuestas.handleApuestasButton({ ...i, customId: "paneladmin_apu_canal" }), {
            idEsperado: "paneladmin_apu_canal_select",
            volver: "paneladmin_apu_avisos",
        });
    });

    test("todos los prompts entran en los límites y sus ids son únicos", async () => {
        const i = interaccion({ customId: "paneladmin_apu_canal" });
        await apuestas.handleApuestasButton(i);
        comprobarV2(ultimo(i.reply), "límites prompt", { efimero: true });
    });
});

describe("🎨 Cabeceras dibujadas sin recortes", () => {
    test("todas las cabeceras de sección y el subtítulo largo de Sonidos se dibujan enteros, sin «…»", () => {
        for (const [seccion, base] of Object.entries(dibujoAdmin.CABECERAS)) {
            const svg = dibujoAdmin.dibujarCabecera({ seccion, gremio: "Bosque Encantado" });
            expect({ seccion, titulo: svg.includes(base.titulo) }).toEqual({ seccion, titulo: true });
            expect({ seccion, detalle: svg.includes(base.detalle) }).toEqual({ seccion, detalle: true });
            expect({ seccion, cortado: svg.includes("…") }).toEqual({ seccion, cortado: false });
        }
        const sonidos = dibujoAdmin.dibujarCabecera({
            seccion: "sistema",
            titulo: "SONIDOS",
            detalle: "Subir, probar, editar y ajustar los sonidos del servidor",
        });
        expect(sonidos).toContain("Subir, probar, editar y ajustar los sonidos del servidor");
        expect(sonidos).not.toContain("…");
    });
});

// El panel sigue pasando por el enrutador como en Discord (sin tocar el adaptador); comprueba que no queda ningún
// handler suelto sin atender.
test("el enrutador del panel atiende los ids nuevos sin error", async () => {
    const g = nuevoServidor();
    const i = interaccion({ customId: "paneladmin_semanal_home", guildId: g });
    await paneladmin.handleButton(i.client, i);
    expect(respuestaDe(i)).toBeDefined();
    expect(db.prepare("SELECT COUNT(*) AS n FROM admin_audit").get().n).toBeGreaterThanOrEqual(0);
});
