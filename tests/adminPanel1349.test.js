// 🛡️ Panel admin (#1349): Economía y depósito (seguro y depósito) y 🎟️ Más economía (lotería, torneo, carreras y
// bingo) por filas en Components V2, con cabecera dibujada y vuelta al banco y a Config Global. Mismos ids, modales,
// validaciones, auditoría y repintado del torneo; los formularios pintan su resultado en el panel o en privado.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const torneos = require("../src/systems/torneos");
const enviosTorneos = require("../src/discord/envios/torneos");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1349-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
const T = 1_800_000_000_000;

function servidor(guildId) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, ...extra } = {}) {
    return {
        customId: "",
        guildId,
        guild: servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: admin ? PERMISOS : { has: () => false },
        member: { permissions: admin ? PERMISOS : { has: () => false } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
        },
        message: { id: "msg-1349", flags: FLAG_V2, attachments: [], components: [] },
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
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(lista.length).toBeGreaterThan(0);
    expect(botones(payload).length).toBeGreaterThan(0);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply) || ultimo(i.followUp);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

async function formulario(customId, fields, extra = {}) {
    const i = interaccion({ customId, fields, ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

const boton = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

beforeEach(() => {
    limpiarCachesImagen();
    db.prepare("DELETE FROM torneo_inscritos").run();
    db.prepare("DELETE FROM torneos").run();
    db.prepare("DELETE FROM loteria_boletos").run();
    db.prepare("DELETE FROM loteria_sorteos").run();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("Economía y depósito", () => {
    test("sale por filas en V2 con cabecera dibujada, seguro, depósito, Más economía y vuelta al banco y a Config Global", async () => {
        const g = "g-1349-economia";
        guildSettings.setSetting(g, "economia.seguro_precio", 750);
        const payload = await pulsar("paneladmin_cfg_economia", { guildId: g });
        expect(payload.flags & EPHEMERAL).toBe(0);
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toMatch(/^paneladmin-banco-[0-9a-f]+\.png$/);
        const t = texto(payload);
        expect(t).toContain("Seguro antirrobo");
        expect(t).toContain("Prima: **750** 🪙");
        expect(t).toContain("Depósito a plazo");
        expect(t).toContain("7 días");
        expect(t).toContain("Más economía");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_economia_seguro_edit",
                "paneladmin_cfg_economia_deposito_edit",
                "paneladmin_ecox_home",
                "paneladmin_bank_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_cfg_economia_seguro_edit").label).toBe("✏️ Editar");
        expect(boton(payload, "paneladmin_cfg_economia_deposito_edit").label).toBe("✏️ Editar");
        expect(boton(payload, "paneladmin_ecox_home").label).toBe("Abrir ▸");
        expect(boton(payload, "paneladmin_bank_home").label).toBe("◀ Banco");
        expect(boton(payload, "paneladmin_cfg_home").label).toBe("⚙️ Config Global");
        expect(boton(payload, "paneladmin_home").label).toBe("◀ Panel principal");
    });

    test("si falla el dibujo, la pantalla sale sin imagen con las filas y sus botones", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const payload = await pulsar("paneladmin_cfg_economia");
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("## 🛡️ Economía y depósito");
        expect(ids(payload)).toEqual(
            expect.arrayContaining(["paneladmin_cfg_economia_seguro_edit", "paneladmin_cfg_economia_deposito_edit"]),
        );
    });

    test("los botones abren los mismos formularios de seguro y depósito con los valores actuales", async () => {
        const g = "g-1349-modales";
        guildSettings.setSetting(g, "economia.seguro_precio", 1234);
        for (const [id, modalId, valor] of [
            ["paneladmin_cfg_economia_seguro_edit", "paneladmin_cfg_economia_seguro_modal", "1234"],
            ["paneladmin_cfg_economia_deposito_edit", "paneladmin_cfg_economia_deposito_modal", "1000"],
        ]) {
            const i = interaccion({ customId: id, guildId: g });
            await paneladmin.handleButton(i.client, i);
            expect(i.showModal).toHaveBeenCalledTimes(1);
            const modal = i.showModal.mock.calls[0][0].toJSON();
            expect(modal.custom_id).toBe(modalId);
            expect(JSON.stringify(modal.components)).toContain(valor);
            expect(i.update).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
    });

    test("guardar seguro válido audita y repinta el panel con aviso; fuera de rango avisa sin guardar", async () => {
        const g = "g-1349-seguro";
        const valido = await formulario(
            "paneladmin_cfg_economia_seguro_modal",
            { getTextInputValue: (c) => ({ precio: "1500", horas: "12", cooldown: "2", tope: "3" })[c] },
            { guildId: g },
        );
        expect(texto(valido)).toContain("✅ Seguro antirrobo actualizado.");
        expect(ids(valido)).toEqual(
            expect.arrayContaining(["paneladmin_cfg_economia_seguro_edit", "paneladmin_bank_home", "paneladmin_home"]),
        );
        expect(guildSettings.getSettings(g).economia).toMatchObject({
            seguro_precio: 1500,
            seguro_horas: 12,
            seguro_cooldown_h: 2,
            seguro_tope_dias: 3,
        });
        expect(auditoria(g, "settings.economia.update")).toBe(1);

        const malo = await formulario(
            "paneladmin_cfg_economia_seguro_modal",
            { getTextInputValue: (c) => ({ precio: "0", horas: "12", cooldown: "2", tope: "3" })[c] },
            { guildId: g },
        );
        expect(texto(malo)).toContain("❌ Prima 1-1.000.000");
        expect(ids(malo)).toContain("paneladmin_cfg_economia_seguro_edit");
        expect(guildSettings.getSettings(g).economia.seguro_precio).toBe(1500);
        expect(auditoria(g, "settings.economia.update")).toBe(1);
    });

    test("guardar depósito válido audita y fuera de rango (máximo menor que mínimo) no guarda", async () => {
        const g = "g-1349-deposito";
        const malo = await formulario(
            "paneladmin_cfg_economia_deposito_modal",
            { getTextInputValue: (c) => ({ min: "5000", max: "500", pct7: "2", pct30: "4", pct90: "8" })[c] },
            { guildId: g },
        );
        expect(texto(malo)).toContain("❌ Mínimo 1-1.000.000");
        expect(guildSettings.getSettings(g).economia.deposito_min).toBe(1000);
        expect(auditoria(g, "settings.economia.deposito.update")).toBe(0);

        const bueno = await formulario(
            "paneladmin_cfg_economia_deposito_modal",
            { getTextInputValue: (c) => ({ min: "500", max: "5000", pct7: "2", pct30: "4", pct90: "8" })[c] },
            { guildId: g },
        );
        expect(texto(bueno)).toContain("✅ Depósito a plazo actualizado.");
        expect(guildSettings.getSettings(g).economia).toMatchObject({
            deposito_min: 500,
            deposito_max: 5000,
            deposito_pct_7: 2,
            deposito_pct_90: 8,
        });
        expect(auditoria(g, "settings.economia.deposito.update")).toBe(1);
    });

    test("un formulario que no viene del mensaje del panel responde en privado V2 tras diferir", async () => {
        const g = "g-1349-privado";
        const i = interaccion({
            customId: "paneladmin_cfg_economia_seguro_modal",
            guildId: g,
            isFromMessage: () => false,
            fields: { getTextInputValue: (c) => ({ precio: "1500", horas: "12", cooldown: "2", tope: "3" })[c] },
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(p.content ?? null).toBeNull();
        expect(p.embeds ?? []).toEqual([]);
        expect(texto(p)).toContain("Seguro antirrobo actualizado");
        expect(ids(p)).toContain("paneladmin_bank_home");
        comprobarV2(p);
    });
});

describe("Más economía", () => {
    test("sin torneo: filas y botones para lotería, torneo, carreras y bingo; crear activo y cancelar deshabilitado", async () => {
        const g = "g-1349-ecox-vacio";
        const payload = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(payload.files).toHaveLength(1);
        const t = texto(payload);
        expect(t).toContain("🎟️ Lotería");
        expect(t).toContain("Boleto:");
        expect(t).toContain("🏆 Torneo de casino");
        expect(t).toContain("Ninguno en marcha");
        expect(t).toContain("🏇 Carreras");
        expect(t).toContain("Apagadas");
        expect(t).toContain("🎱 Bingo");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_ecox_loteria",
                "paneladmin_ecox_torneo",
                "paneladmin_ecox_torneo_cancelar",
                "paneladmin_ecox_carreras",
                "paneladmin_ecox_bingo",
                "paneladmin_cfg_economia",
                "paneladmin_bank_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(false);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(true);
        expect(boton(payload, "paneladmin_bank_home").label).toBe("◀ Banco");
        expect(boton(payload, "paneladmin_cfg_economia").label).toBe("🛡️ Economía");
        expect(boton(payload, "paneladmin_cfg_home").label).toBe("⚙️ Config Global");
        expect(boton(payload, "paneladmin_home").label).toBe("◀ Panel principal");
    });

    test("torneo en inscripción con canal: crear deshabilitado, cancelar habilitado y datos visibles", async () => {
        const g = "g-1349-inscripcion";
        const t = torneos.crear(
            { guildId: g, porId: ADMIN, juego: "blackjack", inscripcion: 500, empiezaEnMin: 10, horas: 2, channelId: "canal-torneo" },
            T,
        ).torneo;
        const payload = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(texto(payload)).toContain(`#${t.id} · blackjack`);
        expect(texto(payload)).toContain("500");
        expect(texto(payload)).toContain("<#canal-torneo>");
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(true);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(false);
    });

    test("torneo sin canal se ve sin romperse y deja cancelar si está en inscripción", async () => {
        const g = "g-1349-sin-canal";
        torneos.crear({ guildId: g, porId: ADMIN, juego: "todos", inscripcion: 100, empiezaEnMin: 10, horas: 1 }, T);
        const payload = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(texto(payload)).toContain("Canal: sin canal");
        expect(texto(payload)).toContain("todos");
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(true);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(false);
    });

    test("torneo en curso: crear y cancelar deshabilitados", async () => {
        const g = "g-1349-curso";
        const t = torneos.crear({ guildId: g, porId: ADMIN, juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 }, T).torneo;
        ["u-uno", "u-dos"].forEach((u) => torneos.inscribir(t.id, u, T));
        expect(torneos.avanzar(t.id, t.empieza).paso).toBe("empieza");
        const payload = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(texto(payload)).toContain("El torneo ya ha empezado: no se puede cancelar.");
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(true);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(true);
    });

    test("torneo terminado: ya no hay torneo en marcha, crear habilitado y cancelar deshabilitado", async () => {
        const g = "g-1349-terminado";
        const t = torneos.crear({ guildId: g, porId: ADMIN, juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 }, T).torneo;
        ["u-uno", "u-dos"].forEach((u) => torneos.inscribir(t.id, u, T));
        torneos.avanzar(t.id, t.empieza);
        expect(torneos.avanzar(t.id, t.termina).paso).toBe("terminado");
        const payload = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(texto(payload)).toContain("Ninguno en marcha");
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(false);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(true);
    });

    test("cancelar torneo pide confirmación con vuelta, repinta el mensaje del torneo y audita una vez", async () => {
        const g = "g-1349-cancelar";
        const t = torneos.crear({ guildId: g, porId: ADMIN, juego: "blackjack", inscripcion: 100, empiezaEnMin: 10, horas: 1 }, T).torneo;
        const repintar = jest.spyOn(enviosTorneos, "repintar").mockResolvedValue(true);

        const confirmacion = await pulsar("paneladmin_ecox_torneo_cancelar", { guildId: g });
        expect(texto(confirmacion)).toContain("Se devuelve la inscripción");
        expect(ids(confirmacion)).toEqual(["paneladmin_ecox_torneo_cancelar_si", "paneladmin_ecox_home"]);

        const hecho = await pulsar("paneladmin_ecox_torneo_cancelar_si", { guildId: g });
        expect(texto(hecho)).toContain("Torneo cancelado y devuelto.");
        expect(ids(hecho)).toEqual(
            expect.arrayContaining(["paneladmin_ecox_loteria", "paneladmin_ecox_torneo_cancelar", "paneladmin_bank_home"]),
        );
        expect(ids(hecho)).not.toContain("paneladmin_ecox_torneo_cancelar_si");
        expect(boton(hecho, "paneladmin_ecox_torneo").disabled).toBe(false);
        expect(boton(hecho, "paneladmin_ecox_torneo_cancelar").disabled).toBe(true);
        expect(torneos.obtener(t.id).estado).toBe("cancelado");
        expect(repintar).toHaveBeenCalledTimes(1);
        expect(auditoria(g, "settings.torneo.cancelar")).toBe(1);

        const otraVez = await pulsar("paneladmin_ecox_torneo_cancelar_si", { guildId: g });
        expect(texto(otraVez)).toContain("No hay ningún torneo en marcha.");
        expect(repintar).toHaveBeenCalledTimes(1);
        expect(auditoria(g, "settings.torneo.cancelar")).toBe(1);
    });

    test("formularios de Más economía: válidos guardan y auditan con aviso, fuera de rango avisan sin guardar", async () => {
        const g = "g-1349-formularios";
        const loteriaOk = await formulario(
            "paneladmin_ecox_loteria_modal",
            {
                getTextInputValue: (c) => ({ precio: "250", max: "5" })[c],
                getSelectedChannels: () => new Map([["canal-loteria", {}]]),
            },
            { guildId: g },
        );
        expect(texto(loteriaOk)).toContain("✅ Lotería actualizada.");
        expect(guildSettings.getSettings(g).loteria).toMatchObject({ precio: 250, max_boletos: 5, canal: "canal-loteria" });
        expect(auditoria(g, "settings.loteria.update")).toBe(1);

        const loteriaMala = await formulario(
            "paneladmin_ecox_loteria_modal",
            { getTextInputValue: (c) => ({ precio: "0", max: "5" })[c] },
            { guildId: g },
        );
        expect(texto(loteriaMala)).toContain("❌ Precio de 1 a 100.000");
        expect(guildSettings.getSettings(g).loteria.precio).toBe(250);
        expect(auditoria(g, "settings.loteria.update")).toBe(1);

        const carrerasMal = await formulario("paneladmin_ecox_carreras_modal", { getTextInputValue: () => "5" }, { guildId: g });
        expect(texto(carrerasMal)).toContain("❌ La apuesta máxima va de 10 a 1.000.000.");
        expect(auditoria(g, "settings.carreras.update")).toBe(0);

        const carrerasOk = await formulario(
            "paneladmin_ecox_carreras_modal",
            {
                getTextInputValue: () => "2000",
                getSelectedChannels: () => new Map([["canal-carreras", {}]]),
            },
            { guildId: g },
        );
        expect(texto(carrerasOk)).toContain("✅ Carreras actualizadas.");
        expect(guildSettings.getSettings(g).carreras).toMatchObject({ canal: "canal-carreras", max_apuesta: 2000 });

        const bingoMal = await formulario("paneladmin_ecox_bingo_modal", { getTextInputValue: () => "0" }, { guildId: g });
        expect(texto(bingoMal)).toContain("❌ La entrada va de 1 a 100.000.");
        const bingoOk = await formulario("paneladmin_ecox_bingo_modal", { getTextInputValue: () => "75" }, { guildId: g });
        expect(texto(bingoOk)).toContain("✅ Bingo actualizado.");
        expect(guildSettings.getSettings(g).bingo.entrada).toBe(75);
        expect(auditoria(g, "settings.bingo.update")).toBe(1);
    });

    test("crear torneo desde el formulario del panel lo publica, audita y repinta con aviso", async () => {
        const g = "g-1349-crear";
        const publicar = jest.spyOn(enviosTorneos, "publicar").mockResolvedValue({ ok: true });
        const payload = await formulario(
            "paneladmin_ecox_torneo_modal",
            {
                getTextInputValue: (c) => ({ inscripcion: "300", empieza: "30", horas: "2" })[c],
                getStringSelectValues: () => ["blackjack"],
                getSelectedChannels: () => new Map([["canal-crear", {}]]),
            },
            { guildId: g },
        );
        expect(texto(payload)).toMatch(/Torneo #\d+ creado\./);
        expect(torneos.activo(g)).toMatchObject({ juego: "blackjack", inscripcion: 300, channelId: "canal-crear" });
        expect(publicar).toHaveBeenCalledTimes(1);
        expect(auditoria(g, "settings.torneo.crear")).toBe(1);
        expect(boton(payload, "paneladmin_ecox_torneo").disabled).toBe(true);
        expect(boton(payload, "paneladmin_ecox_torneo_cancelar").disabled).toBe(false);

        const malo = await formulario(
            "paneladmin_ecox_torneo_modal",
            {
                getTextInputValue: (c) => ({ inscripcion: "0", empieza: "30", horas: "2" })[c],
                getStringSelectValues: () => ["blackjack"],
                getSelectedChannels: () => new Map([["canal-crear", {}]]),
            },
            { guildId: g },
        );
        expect(texto(malo)).toContain("❌");
        expect(auditoria(g, "settings.torneo.crear")).toBe(1);
        expect(publicar).toHaveBeenCalledTimes(1);
    });

    test("un formulario de Más economía que no viene del panel responde en privado V2", async () => {
        const g = "g-1349-ecox-privado";
        const i = interaccion({
            customId: "paneladmin_ecox_bingo_modal",
            guildId: g,
            isFromMessage: () => false,
            fields: { getTextInputValue: () => "75" },
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = ultimo(i.editReply);
        expect(texto(p)).toContain("Bingo actualizado");
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_ecox_bingo", "paneladmin_bank_home"]));
        comprobarV2(p);
    });
});

describe("mensajes antiguos y permisos", () => {
    const viejo = {
        id: "msg-viejo-1349",
        flags: 0,
        content: "texto viejo",
        embeds: [{ data: { title: "Panel antiguo" } }],
        attachments: [],
    };

    test("un mensaje antiguo pasa a V2 al pulsar Economía o Más economía y si no se puede editar se abre en privado", async () => {
        for (const [customId, esperado] of [
            ["paneladmin_cfg_economia", "paneladmin_cfg_economia_seguro_edit"],
            ["paneladmin_ecox_home", "paneladmin_ecox_loteria"],
        ]) {
            const a = interaccion({ customId, message: viejo });
            await paneladmin.handleButton(a.client, a);
            expect(a.deferUpdate).toHaveBeenCalledWith();
            const p = ultimo(a.editReply);
            comprobarV2(p);
            expect(p.flags & EPHEMERAL).toBe(0);
            expect(p.attachments).toEqual([]);
            expect(ids(p)).toEqual(expect.arrayContaining([esperado, "paneladmin_bank_home"]));

            const b = interaccion({
                customId,
                message: viejo,
                editReply: jest.fn(async () => {
                    throw new Error("Cannot edit message");
                }),
            });
            await paneladmin.handleButton(b.client, b);
            const privado = ultimo(b.followUp);
            expect(privado.flags & FLAG_V2).toBe(FLAG_V2);
            expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
            expect(ids(privado)).toEqual(expect.arrayContaining([esperado, "paneladmin_bank_home"]));
            comprobarV2(privado);
        }
    });

    test("un mensaje antiguo de confirmación del torneo se convierte a V2 al pulsar cancelar", async () => {
        const i = interaccion({ customId: "paneladmin_ecox_torneo_cancelar", message: viejo });
        await paneladmin.handleButton(i.client, i);
        const p = ultimo(i.update);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.content ?? null).toBeNull();
        expect(p.embeds ?? []).toEqual([]);
        expect(p.attachments).toEqual([]);
        expect(ids(p)).toEqual(["paneladmin_ecox_torneo_cancelar_si", "paneladmin_ecox_home"]);
        comprobarV2(p);
    });

    test("sin permiso de admin no abre economías, no cancela torneos ni guarda formularios", async () => {
        const sinPermiso = { has: () => false };
        for (const customId of [
            "paneladmin_cfg_economia",
            "paneladmin_ecox_home",
            "paneladmin_ecox_torneo_cancelar",
            "paneladmin_ecox_torneo_cancelar_si",
        ]) {
            const i = interaccion({ customId, memberPermissions: sinPermiso });
            await paneladmin.handleButton(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
            expect(i.followUp).not.toHaveBeenCalled();
        }
        for (const customId of ["paneladmin_cfg_economia_seguro_modal", "paneladmin_ecox_loteria_modal"]) {
            const i = interaccion({ customId, memberPermissions: sinPermiso });
            await paneladmin.handleModal(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
            expect(i.followUp).not.toHaveBeenCalled();
        }
    });
});
