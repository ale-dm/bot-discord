// 🛠️ Panel admin en Components V2 (#1343): el adaptador común convierte toda pantalla del panel a V2 (también al
// editar un mensaje abierto antes del cambio), limpia content/embeds y adjuntos en cada edición y no manda el flag de
// efímero al editar; los errores y avisos de solo texto siguen en privado y las respuestas con fichero (CSV, audio)
// siguen como estaban. Todo pasa por el enrutador del comando, como en Discord.
const { MessageFlags } = require("discord.js");
const paneladmin = require("../src/commands/admin/paneladmin");
const guildSettings = require("../src/systems/guildSettings");
const panel = require("../src/adminPanel/estadisticas");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const tts = require("../src/services/tts");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids } = require("./helpers/v2");

const G = "g-admin-v2";
const EPHEMERAL = MessageFlags.Ephemeral;
const ultimo = (mock) => mock.mock.calls.at(-1)[0];

beforeEach(() => {
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
    panel._vaciarCache();
    panel.opciones.render = jest.fn(() => Buffer.from("png-falso"));
    panel.opciones.ahora = () => Date.parse("2026-10-24T10:00:00.000Z");
});

afterEach(() => {
    jest.restoreAllMocks();
    panel.opciones.render = null;
    panel.opciones.ahora = () => Date.now();
    panel._vaciarCache();
    guildSettings.setSetting(G, "mantenimiento.activo", false);
});

function interaccion(extra = {}) {
    return {
        customId: "paneladmin_home",
        guildId: G,
        guild: {
            id: G,
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        user: { id: "admin", username: "admin", tag: "admin#1" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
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

function comprobarLimites(payload, nombre = "pantalla") {
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
}

function comprobarEdicion(payload, nombre = "edición") {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & EPHEMERAL }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    expect(Array.isArray(payload.attachments)).toBe(true);
    comprobarLimites(payload, nombre);
}

describe("adaptador V2 del panel admin", () => {
    test("run abre la portada en V2, privada, con sus secciones y botones", async () => {
        const i = interaccion({ isButton: () => false, customId: "" });
        await paneladmin.run(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(p.content).toBeNull();
        expect(p.embeds).toEqual([]);
        expect(p.attachments).toEqual([]);
        expect(texto(p)).toContain("🗂️ Secciones");
        expect(texto(p)).toContain("Banco y economía");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_bank_home",
                "paneladmin_niveles_pase_home",
                "paneladmin_cfg_home",
                "paneladmin_cat_home",
                "paneladmin_media_home",
                "paneladmin_sistema_home",
                "paneladmin_audit",
                "paneladmin_home",
            ]),
        );
        comprobarLimites(p, "portada");
    });

    test("editar el panel desde un mensaje abierto antes del cambio lo pasa a V2 limpio y sin efímero", async () => {
        const viejo = { id: "msg-viejo", content: "texto viejo", embeds: [{ data: { title: "Panel antiguo" } }] };
        const a = interaccion({ customId: "paneladmin_home", message: viejo });
        await paneladmin.handleButton(a.client, a);
        expect(a.deferUpdate).toHaveBeenCalledWith();
        const p1 = ultimo(a.editReply);
        comprobarEdicion(p1, "home desde mensaje viejo");
        expect(texto(p1)).toContain("🗂️ Secciones");

        const b = interaccion({ customId: "paneladmin_home", message: viejo });
        await paneladmin.handleButton(b.client, b);
        const p2 = ultimo(b.editReply);
        comprobarEdicion(p2, "home otra vez");
        expect(p2.attachments).not.toBe(p1.attachments);
    });

    test("una edición que antes era texto suelto sale en V2 con el texto", async () => {
        const i = interaccion({ customId: "paneladmin_perfiles_editar_999999" });
        await paneladmin.handleButton(i.client, i);
        const p = ultimo(i.update);
        comprobarEdicion(p, "perfil que ya no existe");
        expect(texto(p)).toContain("ya no existe");
        expect(p.components[0].toJSON().type).toBe(17);
    });

    test("si Discord no deja editar el mensaje viejo, se abre la misma pantalla en privado y en V2", async () => {
        const i = interaccion({
            customId: "paneladmin_home",
            editReply: jest.fn(async () => {
                throw new Error("Cannot edit message");
            }),
        });
        await paneladmin.handleButton(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const p = ultimo(i.followUp);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("🗂️ Secciones");
        expect(ids(p)).toContain("paneladmin_bank_home");
    });

    test("si falla el editReply tras deferUpdate, la pantalla sale en un privado nuevo con su gráfica", async () => {
        const i = interaccion({
            customId: "paneladmin_stats_home",
            editReply: jest.fn(async () => {
                throw new Error("Cannot edit message");
            }),
        });
        await paneladmin.handleButton(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        const p = ultimo(i.followUp);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("## 📊 💬 Mensajes · 7 días");
        expect(p.files[0].name).toBe("estadisticas.png");
    });

    test("showModal y deferReply no se tocan; el modal sale igual", async () => {
        const i = interaccion({ customId: "paneladmin_bank_buscarusuario" });
        await paneladmin.handleButton(i.client, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0];
        expect(modal.toJSON().custom_id).toBe("paneladmin_bank_buscarusuario_modal");
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("las respuestas con fichero siguen como estaban: CSV y audio", async () => {
        const csv = interaccion({ customId: "paneladmin_sis_tareas_csv" });
        await paneladmin.handleButton(csv.client, csv);
        const pCsv = ultimo(csv.reply);
        expect(pCsv.flags & FLAG_V2).toBe(0);
        expect(pCsv.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(pCsv.content).toBe("📄 El registro de tareas:");
        expect(pCsv.files[0].name).toBe("tareas.csv");

        jest.spyOn(tts, "synthesizeSpeech").mockResolvedValue(Buffer.alloc(44));
        jest.spyOn(tts, "motorActual").mockReturnValue("Edge (Álvaro)");
        const voz = interaccion({ customId: "paneladmin_sis_voz" });
        await paneladmin.handleButton(voz.client, voz);
        expect(voz.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const pVoz = ultimo(voz.editReply);
        expect(pVoz.flags).toBeUndefined();
        expect(pVoz.content).toContain("Edge (Álvaro)");
        expect(pVoz.files[0].name).toBe("muestra-voz.wav");
    });

    test("los errores y los avisos sin permiso siguen en privado y como texto", async () => {
        const noAdmin = interaccion({ customId: "paneladmin_home", memberPermissions: { has: () => false } });
        await paneladmin.handleButton(noAdmin.client, noAdmin);
        expect(noAdmin.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
        expect(noAdmin.update).not.toHaveBeenCalled();

        const roto = interaccion({
            customId: "paneladmin_home",
            memberPermissions: {
                get has() {
                    throw new Error("permisos rotos");
                },
            },
        });
        await paneladmin.handleButton(roto.client, roto);
        expect(roto.reply).toHaveBeenCalledWith({ content: "Error al procesar botón.", flags: EPHEMERAL });
    });

    test("pulsar dos veces seguidas una acción del panel deja dos pantallas V2 válidas y el mismo efecto", async () => {
        const antes = guildSettings.getSettings(G).mantenimiento.activo;
        const a = interaccion({ customId: "paneladmin_cfg_mantenimiento" });
        const b = interaccion({ customId: "paneladmin_cfg_mantenimiento" });
        await paneladmin.handleButton(a.client, a);
        await paneladmin.handleButton(b.client, b);
        expect(guildSettings.getSettings(G).mantenimiento.activo).toBe(antes);
        comprobarEdicion(ultimo(a.editReply), "mantenimiento 1");
        comprobarEdicion(ultimo(b.editReply), "mantenimiento 2");
        expect(texto(ultimo(a.editReply))).toContain("### ⚙️ Configuración global");
    });
});
