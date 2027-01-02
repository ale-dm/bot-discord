// 🎯 Probabilidad de respuesta del Duende por canal (#670): ajuste en el panel admin, probabilidad efectiva en texto,
// 0 % solo si le hablan, datos estropeados, canal permitido/silencio, muchos canales y permisos de admin.
const fs = require("fs");
const os = require("os");
const path = require("path");
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-prob-canal-"));

const { ComponentType } = require("discord.js");
const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const duendeCommand = require("../src/commands/duende/duende");
const probabilidadCanal = require("../src/systems/duende/probabilidadCanal");
const silencio = require("../src/systems/duende/silencio");
const { registrarMensajes, DUENDE_ACTIVE_WINDOW_MS } = require("../src/core/mensajes");
const paneladmin = require("../src/commands/admin/paneladmin");
const probabilidadPanel = require("../src/adminPanel/settings/probabilidadCanal");
const adminAudit = require("../src/systems/adminAudit");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids: idsV2, botones } = require("./helpers/v2");

jest.mock("../src/commands/duende/duende", () => ({ hablar: jest.fn(async () => {}) }));
jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));

const G = "g-probabilidad-canal";
const CANAL_A = "111111111111111111";
const CANAL_B = "222222222222222222";
const CANAL_C = "333333333333333333";
let n = 0;
let ahora = 1_800_000_000_000;

function cliente() {
    const c = { user: { id: "bot-id" } };
    c.on = (evento, fn) => {
        if (evento === "messageCreate") c.emitir = fn;
    };
    return c;
}

function mensaje({ contenido = "hola", autor = "u1", canal = CANAL_A, mencion = false } = {}) {
    return {
        id: `msg-prob-${++n}`,
        content: contenido,
        channelId: canal,
        guildId: G,
        guild: { id: G },
        member: { id: autor },
        author: { id: autor, bot: false, tag: `${autor}#1` },
        attachments: new Map(),
        mentions: { has: (x) => mencion && x === "bot-id" },
        channel: { id: canal, sendTyping: jest.fn(async () => {}), send: jest.fn(async () => ({})) },
        react: jest.fn(async () => {}),
    };
}

function interaccion(customId, extra = {}) {
    return {
        customId,
        guildId: G,
        guild: { id: G },
        user: { id: "admin-prob", username: "admin", tag: "admin#0001" },
        member: { permissions: { has: () => true } },
        isFromMessage: () => true,
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function camposModal(canal, porcentaje) {
    return {
        getTextInputValue: (id) => (id === "porcentaje" ? porcentaje : ""),
        getSelectedChannels: (id) => (id === "canal" && canal ? new Map([[canal, { id: canal }]]) : new Map()),
    };
}

let c;
beforeEach(() => {
    jest.clearAllMocks();
    ahora += 10 * DUENDE_ACTIVE_WINDOW_MS;
    jest.spyOn(Date, "now").mockImplementation(() => ahora);
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    silencio.levantar(CANAL_A);
    silencio.levantar(CANAL_B);
    guildSettings.setManySettings(G, {
        "duende.allowed_channel_id": "",
        "duende.canales_probabilidad": "",
        "duende.espontaneo_enabled": 0,
    });
    c = cliente();
    registrarMensajes(c);
});
afterEach(() => {
    jest.restoreAllMocks();
});

describe("probabilidad efectiva en el chat de texto", () => {
    test("sin ajuste se usan la probabilidad global y la ventana activa como siempre", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.15);
        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_C }));
        expect(duendeCommand.hablar).not.toHaveBeenCalled();

        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_C }));
        jest.spyOn(Math, "random").mockReturnValue(0.2);
        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_C }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);
    });

    test("un ajuste del 50 % sustituye a la global solo en su canal", async () => {
        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_A}:50`);
        jest.spyOn(Math, "random").mockReturnValue(0.4);

        await c.emitir(mensaje({ contenido: "hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);

        await c.emitir(mensaje({ contenido: "hola", canal: CANAL_B }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);
    });

    test("en conversación activa vale la mayor entre el ajuste y la activa", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.25);
        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_A}:10`);
        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_A }));
        // La ventana activa (30 %) gana al ajuste del 10 %.
        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_A }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);

        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_B}:50`);
        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_B }));
        jest.spyOn(Math, "random").mockReturnValue(0.4);
        // El ajuste del 50 % gana a la ventana activa del 30 %.
        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_B }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(4);
    });

    test("0 % solo contesta si le hablan: ni probabilidad, ni ventana, ni reacción, ni intervención", async () => {
        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_A}:0`);
        jest.spyOn(Math, "random").mockReturnValue(0);

        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_A }));
        await c.emitir(mensaje({ contenido: "lo que dice Juan es raro", canal: CANAL_A }));
        const risa = mensaje({ contenido: "jajaja", canal: CANAL_A });
        await c.emitir(risa);
        expect(duendeCommand.hablar).not.toHaveBeenCalled();
        expect(risa.react).not.toHaveBeenCalled();

        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);

        // Aunque la ventana activa esté abierta, sin que le hablen no contesta.
        await c.emitir(mensaje({ contenido: "qué buen día hace", canal: CANAL_A }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);
    });

    test("0 % tampoco salta el canal permitido ni el silencio", async () => {
        guildSettings.setManySettings(G, {
            "duende.allowed_channel_id": CANAL_B,
            "duende.canales_probabilidad": `${CANAL_A}:100`,
        });
        jest.spyOn(Math, "random").mockReturnValue(0);
        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).not.toHaveBeenCalled();

        guildSettings.setSetting(G, "duende.allowed_channel_id", "");
        silencio.silenciar(CANAL_A, 10);
        await c.emitir(mensaje({ contenido: "duende, hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).not.toHaveBeenCalled();
    });

    test("un valor guardado estropeado se ignora sin romper la respuesta", async () => {
        guildSettings.setSetting(G, "duende.canales_probabilidad", `basura,${CANAL_A}:abc,${CANAL_B}:150,${CANAL_C}:50,${CANAL_C}:60`);
        expect(probabilidadCanal.listar(G)).toEqual([{ canalId: CANAL_C, porcentaje: 60 }]);
        expect(probabilidadCanal.porcentajeDeCanal(G, CANAL_A)).toBeNull();

        jest.spyOn(Math, "random").mockReturnValue(0.55);
        await c.emitir(mensaje({ contenido: "hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).not.toHaveBeenCalled();
        await c.emitir(mensaje({ contenido: "hola", canal: CANAL_C }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);
    });

    test("un canal borrado conserva su ajuste sin romper la decisión", async () => {
        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_A}:100`);
        expect(probabilidadCanal.porcentajeDeCanal(G, CANAL_A)).toBe(100);
        jest.spyOn(Math, "random").mockReturnValue(0.99);
        await c.emitir(mensaje({ contenido: "hola", canal: CANAL_A }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(1);
    });
});

describe("panel admin: probabilidad por canal", () => {
    test("el panel de Duende tiene el botón y la pantalla enseña los canales ajustados", async () => {
        const duende = interaccion("paneladmin_cfg_duende");
        await paneladmin.handleButton(null, duende);
        expect(idsV2(duende.update.mock.calls[0][0])).toContain("paneladmin_cfg_duende_prob");

        guildSettings.setSetting(G, "duende.canales_probabilidad", `${CANAL_A}:0,${CANAL_B}:75`);
        const i = interaccion("paneladmin_cfg_duende_prob");
        await paneladmin.handleButton(null, i);
        const payload = i.update.mock.calls[0][0];
        const t = texto(payload);
        expect(t).toContain("## 🎯 Probabilidad por canal");
        expect(t).toContain("Canales ajustados (2)");
        expect(t).toContain(`<#${CANAL_A}>`);
        expect(t).toContain("**0 %** (solo si le hablan)");
        expect(t).toContain(`<#${CANAL_B}>`);
        expect(t).toContain("**75 %**");
        expect(idsV2(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_duende_prob_set",
                "paneladmin_cfg_duende_prob_remove",
                "paneladmin_cfg_duende",
                "paneladmin_cfg_home",
                `paneladmin_cfg_duende_prob_row_${CANAL_A}`,
                `paneladmin_cfg_duende_prob_row_${CANAL_B}`,
            ]),
        );
    });

    test("los formularios usan un selector de canal y validan el porcentaje", async () => {
        const abrir = interaccion("paneladmin_cfg_duende_prob_set");
        await paneladmin.handleButton(null, abrir);
        const modal = abrir.showModal.mock.calls[0][0].toJSON();
        const selector = modal.components.find((f) => f.component?.type === ComponentType.ChannelSelect).component;
        expect(selector.max_values).toBe(1);
        expect(selector.required).toBe(true);
        expect(modal.components.some((f) => f.components?.some((c) => c.custom_id === "porcentaje"))).toBe(true);

        const quitar = interaccion("paneladmin_cfg_duende_prob_remove");
        await paneladmin.handleButton(null, quitar);
        expect(quitar.showModal.mock.calls[0][0].data.custom_id).toBe("paneladmin_cfg_duende_prob_remove_modal");

        for (const malo of ["101", "-1", "abc", ""]) {
            const i = interaccion("paneladmin_cfg_duende_prob_set_modal", { fields: camposModal(CANAL_A, malo) });
            await paneladmin.handleModal(null, i);
            expect(i.reply.mock.calls[0][0].content).toMatch(/porcentaje entero de 0 a 100/);
        }
        expect(guildSettings.getSettings(G).duende.canales_probabilidad).toBe("");
    });

    test("ajustar dos veces el mismo canal lo sustituye, audita y quitar vuelve a la global", async () => {
        const primera = interaccion("paneladmin_cfg_duende_prob_set_modal", { fields: camposModal(CANAL_A, "40") });
        await paneladmin.handleModal(null, primera);
        expect(guildSettings.getSettings(G).duende.canales_probabilidad).toBe(`${CANAL_A}:40`);

        const segunda = interaccion("paneladmin_cfg_duende_prob_set_modal", { fields: camposModal(CANAL_A, "65") });
        await paneladmin.handleModal(null, segunda);
        expect(guildSettings.getSettings(G).duende.canales_probabilidad).toBe(`${CANAL_A}:65`);
        expect(texto(segunda.update.mock.calls[0][0])).toContain("**65 %**");

        const auditoria = adminAudit.listRecent(G).filter((r) => r.action === "settings.duende.canal_prob");
        expect(auditoria.length).toBeGreaterThanOrEqual(2);

        const quitar = interaccion("paneladmin_cfg_duende_prob_remove_modal", { fields: camposModal(CANAL_A, "") });
        await paneladmin.handleModal(null, quitar);
        expect(guildSettings.getSettings(G).duende.canales_probabilidad).toBe("");

        const otraVez = interaccion("paneladmin_cfg_duende_prob_remove_modal", { fields: camposModal(CANAL_A, "") });
        await paneladmin.handleModal(null, otraVez);
        expect(otraVez.reply.mock.calls[0][0].content).toMatch(/no tiene ajuste/);
    });

    test("sin permiso de admin no se abre ni se guarda nada", async () => {
        const sinAdmin = { member: { permissions: { has: () => false } } };
        const abrir = interaccion("paneladmin_cfg_duende_prob", sinAdmin);
        await paneladmin.handleButton(null, abrir);
        expect(abrir.update).not.toHaveBeenCalled();
        expect(abrir.reply.mock.calls[0][0].content).toBe("No tienes permisos.");

        const guardar = interaccion("paneladmin_cfg_duende_prob_set_modal", {
            ...sinAdmin,
            fields: camposModal(CANAL_A, "50"),
        });
        await paneladmin.handleModal(null, guardar);
        expect(guardar.reply.mock.calls[0][0].content).toBe("No tienes permisos.");
        expect(guildSettings.getSettings(G).duende.canales_probabilidad).toBe("");
    });

    test("con muchos canales ajustados se pagina sin perder ninguno y sin pasar de los límites", () => {
        const entradas = Array.from({ length: 80 }, (_, i) => ({
            canalId: String(100000000000000000n + BigInt(i)),
            porcentaje: i % 101,
        }));
        guildSettings.setSetting(G, "duende.canales_probabilidad", probabilidadCanal.serializar(entradas));
        const textos = [];
        for (let pagina = 0; pagina < 20; pagina++) {
            const payload = probabilidadPanel.buildProbabilidadCanalPanel(G, pagina);
            expect(payload.embeds ?? []).toEqual([]);
            const cuenta = contarLimites(payload);
            expect(cuenta.componentes).toBeLessThanOrEqual(40);
            expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
            expect(texto(payload)).toContain("Canales ajustados (80)");
            expect(texto(payload)).not.toMatch(/… y \d+ más\./);
            for (const fila of payload.components[0].toJSON().components.filter((c) => c.type === 1))
                expect(fila.components.length).toBeLessThanOrEqual(5);
            textos.push(texto(payload));
            if (pagina === 0) {
                const next = botones(payload).find((b) => b.custom_id === "paneladmin_cfg_duende_prob_p_1");
                expect(next?.disabled).toBe(false);
            }
            if (pagina > 0 && textos.at(-1) === textos.at(-2)) break;
        }
        const todo = textos.join("\n");
        expect(todo).toContain(`<#${entradas[0].canalId}>`);
        expect(todo).toContain(`<#${entradas.at(-1).canalId}>`);
        expect(textos.length).toBeGreaterThan(1);
    });

    test("un valor guardado estropeado no rompe la pantalla", async () => {
        guildSettings.setSetting(G, "duende.canales_probabilidad", "basura,,::::,123:50");
        const i = interaccion("paneladmin_cfg_duende_prob");
        await paneladmin.handleButton(null, i);
        expect(texto(i.update.mock.calls[0][0])).toMatch(/Ninguno/);
    });
});
