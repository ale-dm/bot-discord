// 🧾 Panel admin (#1348): historial global y auditoría por filas en Components V2, y confirmaciones destructivas
// con Sí/Cancelar y vuelta a su sección (XP, moderación, roles temporales, elecciones y torneo). Solo presentación:
// se conservan los ids, las reglas, la auditoría y las operaciones; un cancelar nunca vuelve al banco si no es del banco.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const adminAudit = require("../src/systems/adminAudit");
const xp = require("../src/systems/xpSystem");
const moderacion = require("../src/systems/moderacion");
const rolesTemporales = require("../src/systems/rolesTemporales");
const torneos = require("../src/systems/torneos");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1348-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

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
        message: { id: "msg-1348", flags: FLAG_V2, attachments: [], components: [] },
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

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

beforeEach(() => {
    db.prepare("DELETE FROM historial").run();
    db.prepare("DELETE FROM banco").run();
    db.prepare("DELETE FROM torneo_inscritos").run();
    db.prepare("DELETE FROM torneos").run();
});

describe("historial global por filas", () => {
    function llenar(guildId, cantidad, { largo = false } = {}) {
        const u = "123456789012345678";
        db.prepare("INSERT OR IGNORE INTO banco (userId, saldo, enMano, negro) VALUES (?, 1000, 500, 0)").run(u);
        for (let k = 0; k < cantidad; k++) {
            const descripcion = largo ? `Movimiento ${k} ` + "descripción muy larga ".repeat(30) : `Movimiento ${k}`;
            db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'otro')").run(
                u,
                new Date(Date.now() - k * 1000).toISOString(),
                descripcion,
                k % 2 ? 10 : -10,
            );
        }
        return guildId;
    }

    test("los movimientos salen en filas, paginados y con vuelta al banco, sin perder las flechas", async () => {
        const g = nuevoServidor();
        llenar(g, 12);
        const p1 = await pulsar("paneladmin_bank_historialglobal", { guildId: g });
        expect(texto(p1)).toContain("## 📜 Historial global");
        expect(texto(p1)).toContain("Movimiento 0");
        expect(texto(p1)).toContain("Página 1/2");
        expect(texto(p1).split("\n### ").length - 1).toBe(10);
        expect(ids(p1)).toEqual(expect.arrayContaining(["paneladmin_bank_historialglobal_page_1", "paneladmin_bank_home"]));

        const p2 = await pulsar("paneladmin_bank_historialglobal_page_1", { guildId: g });
        expect(texto(p2)).toContain("Página 2/2");
        expect(texto(p2)).toContain("Movimiento 11");
        expect(texto(p2).split("\n### ").length - 1).toBe(2);
        expect(ids(p2)).not.toContain("paneladmin_bank_historialglobal_page_2");
        expect(ids(p2)).toContain("paneladmin_bank_home");
    });

    test("una página fuera de rango se ajusta a la última y el historial vacío se ve sin movimientos", async () => {
        const g = nuevoServidor();
        llenar(g, 12);
        const vieja = await pulsar("paneladmin_bank_historialglobal_page_99", { guildId: g });
        expect(texto(vieja)).toContain("Página 2/2");
        expect(texto(vieja)).toContain("Movimiento 11");

        db.prepare("DELETE FROM historial").run();
        const vacio = nuevoServidor();
        const p = await pulsar("paneladmin_bank_historialglobal", { guildId: vacio });
        expect(texto(p)).toContain("Sin movimientos.");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
    });

    test("con descripciones largas se mantiene en 40 componentes y 4.000 caracteres", async () => {
        const g = nuevoServidor();
        llenar(g, 12, { largo: true });
        const p = await pulsar("paneladmin_bank_historialglobal", { guildId: g });
        expect(texto(p)).toContain("Movimiento 0");
        expect(ids(p)).toContain("paneladmin_bank_historialglobal_page_1");
    });

    test("la auditoría de consulta solo se apunta al abrir, no al paginar ni al volver", async () => {
        const g = nuevoServidor();
        llenar(g, 12);
        await pulsar("paneladmin_bank_historialglobal", { guildId: g });
        await pulsar("paneladmin_bank_historialglobal_page_1", { guildId: g });
        await pulsar("paneladmin_bank_home", { guildId: g });
        const filas = adminAudit.listRecent(g, 20).filter((f) => f.action === "consulta.historial_global");
        expect(filas).toHaveLength(1);
    });
});

describe("auditoría por filas", () => {
    test("cada acción sale en su fila, con filtro y paginación, y una página fuera de rango se ajusta", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 25; i++) adminAudit.logAdminAction({ guildId: g, actorId: ADMIN, action: `bank.x${i}`, details: { i } });
        const p = await pulsar("paneladmin_audit", { guildId: g });
        expect(texto(p)).toContain("## 🧾 Auditoría Admin");
        expect(texto(p).split("\n### ").length - 1).toBe(10);
        expect(texto(p)).toContain("**bank.x24**");
        expect(texto(p)).toContain("Página 1/3");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_audit_page_-1",
                "paneladmin_audit_refresh",
                "paneladmin_audit_page_1",
                "paneladmin_home",
                "paneladmin_audit_filtro",
            ]),
        );

        const vieja = await pulsar("paneladmin_audit_page_99", { guildId: g });
        expect(texto(vieja)).toContain("Página 3/3");
        expect(texto(vieja).split("\n### ").length - 1).toBe(5);

        const sel = interaccion({ guildId: g, customId: "paneladmin_audit_filtro", values: ["bank"] });
        await paneladmin.handleStringSelect(sel.client, sel);
        const filtrada = ultimo(sel.update);
        comprobarV2(filtrada);
        expect(texto(filtrada)).toContain("Página 1/3 · Filtro: 🏦 Banco");
        expect(ids(filtrada)).toEqual(expect.arrayContaining(["paneladmin_audit_page_1_bank", "paneladmin_audit_refresh_bank"]));
    });

    test("sin registros lo dice y los detalles largos no se salen de los límites", async () => {
        const vacio = nuevoServidor();
        const p = await pulsar("paneladmin_audit", { guildId: vacio });
        expect(texto(p)).toContain("Sin registros todavía.");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_audit_refresh", "paneladmin_home"]));

        const g = nuevoServidor();
        for (let i = 0; i < 10; i++) {
            adminAudit.logAdminAction({ guildId: g, actorId: ADMIN, action: "texto.largo", details: { i, texto: "x".repeat(5000) } });
        }
        const largo = await pulsar("paneladmin_audit", { guildId: g });
        expect(texto(largo).split("\n### ").length - 1).toBe(10);
    });
});

describe("confirmaciones destructivas con vuelta", () => {
    test("reset de XP: confirmación V2 en el panel, cancelar vuelve a su sección y el resultado deja volver a usuarios", async () => {
        const g = nuevoServidor();
        const u = "130000000000000001";
        xp.setConfig(g, "streak_enabled", "0");
        await xp.adjustUserXp(servidor(g), u, 300);
        const modal = interaccion({
            guildId: g,
            customId: "paneladmin_levels_user_reset_modal",
            fields: { getSelectedUsers: () => new Map([[u, {}]]) },
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(modal.deferUpdate).toHaveBeenCalledTimes(1);
        expect(modal.reply).not.toHaveBeenCalled();
        const confirmar = ultimo(modal.editReply);
        comprobarV2(confirmar);
        expect(confirmar.flags & EPHEMERAL).toBe(0);
        expect(texto(confirmar)).toContain("¿Confirmar reseteo de XP?");
        expect(ids(confirmar)).toEqual([`paneladmin_levels_confirm_reset_${u}`, "paneladmin_levels_cancel", "paneladmin_levels_users"]);

        const cancelada = await pulsar("paneladmin_levels_cancel", { guildId: g });
        expect(texto(cancelada)).toContain("Acción cancelada");
        expect(ids(cancelada)).toEqual(["paneladmin_levels_users"]);
        expect(db.prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = ?").get(g, u)).toMatchObject({
            xp_total: 300,
        });

        const resultado = await pulsar(`paneladmin_levels_confirm_reset_${u}`, { guildId: g });
        expect(texto(resultado)).toContain("XP reseteada");
        expect(ids(resultado)).toEqual(["paneladmin_levels_users"]);
        expect(db.prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = ?").get(g, u)).toBeUndefined();
    });

    test("la confirmación de reset de XP sale en privado si no viene de un mensaje o el panel ya no se puede editar", async () => {
        const g = nuevoServidor();
        const u = "130000000000000003";
        xp.setConfig(g, "streak_enabled", "0");
        const campos = { getSelectedUsers: () => new Map([[u, {}]]) };
        const fuera = interaccion({
            guildId: g,
            customId: "paneladmin_levels_user_reset_modal",
            isFromMessage: () => false,
            fields: campos,
        });
        await paneladmin.handleModal(fuera.client, fuera);
        expect(fuera.reply).not.toHaveBeenCalled();
        expect(fuera.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const privada = ultimo(fuera.editReply);
        comprobarV2(privada);
        expect(privada.flags & EPHEMERAL).toBe(0);
        expect(texto(privada)).toContain("¿Confirmar reseteo de XP?");
        expect(ids(privada)).toEqual([`paneladmin_levels_confirm_reset_${u}`, "paneladmin_levels_cancel", "paneladmin_levels_users"]);

        const caida = interaccion({
            guildId: g,
            customId: "paneladmin_levels_user_reset_modal",
            deferUpdate: jest.fn(async () => {
                throw new Error("Unknown Message");
            }),
            fields: campos,
        });
        await paneladmin.handleModal(caida.client, caida);
        expect(caida.deferUpdate).toHaveBeenCalledTimes(1);
        expect(caida.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(caida.reply).not.toHaveBeenCalled();
        const respaldo = ultimo(caida.editReply);
        comprobarV2(respaldo);
        expect(texto(respaldo)).toContain("¿Confirmar reseteo de XP?");
    });

    test("confirmar dos veces el reset de XP mantiene el comportamiento de siempre y no rompe", async () => {
        const g = nuevoServidor();
        const u = "130000000000000002";
        xp.setConfig(g, "streak_enabled", "0");
        await xp.adjustUserXp(servidor(g), u, 100);
        await pulsar(`paneladmin_levels_confirm_reset_${u}`, { guildId: g });
        const segunda = await pulsar(`paneladmin_levels_confirm_reset_${u}`, { guildId: g });
        expect(texto(segunda)).toContain("XP reseteada");
        expect(ids(segunda)).toEqual(["paneladmin_levels_users"]);
        const filas = adminAudit.listRecent(g, 20).filter((f) => f.action === "xp.user.reset");
        expect(filas).toHaveLength(2);
    });

    test("limpiar strikes: confirmación V2 con sus ids, cancelar vuelve a la persona y el resultado conserva la vuelta", async () => {
        const g = nuevoServidor();
        moderacion.avisar({ guildId: g, userId: "ana", staffId: "staff", motivo: "Spam en el general" });
        const confirmar = await pulsar("paneladmin_mod_limpiar_ana", { guildId: g });
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining(["paneladmin_mod_limpiarsi_ana", "paneladmin_mod_ver_ana", "paneladmin_mod_home"]),
        );
        expect(texto(confirmar)).toContain("<@ana>");

        const cancelada = await pulsar("paneladmin_mod_ver_ana", { guildId: g });
        expect(texto(cancelada)).toContain("Strikes");
        expect(ids(cancelada)).toContain("paneladmin_mod_home");
        expect(moderacion.vigentes(g, "ana")).toBe(1);

        const resultado = await pulsar("paneladmin_mod_limpiarsi_ana", { guildId: g });
        expect(texto(resultado)).toContain("Retirados 1 strikes");
        expect(ids(resultado)).toContain("paneladmin_mod_home");
        expect(moderacion.vigentes(g, "ana")).toBe(0);
    });

    test("quitar rol temporal: confirmación V2, cancelar y resultado tienen vuelta a su sección", async () => {
        const g = nuevoServidor();
        const guild = servidor(g);
        guild.roles.cache.set("vip", { id: "vip", name: "VIP", position: 5, managed: false });
        const r = rolesTemporales.registrar({ guildId: g, userId: "ana", roleId: "vip", porId: ADMIN, dias: 7 });
        const confirmar = await pulsar(`paneladmin_rtemp_quitar_${r.id}`, { guildId: g, guild });
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining([`paneladmin_rtemp_quitarsi_${r.id}`, `paneladmin_rtemp_ver_${r.id}`, "paneladmin_rtemp_home"]),
        );
        expect(texto(confirmar)).toContain("No se puede deshacer");

        const cancelada = await pulsar("paneladmin_rtemp_home", { guildId: g, guild });
        expect(ids(cancelada)).toEqual(expect.arrayContaining(["paneladmin_rtemp_dar", "paneladmin_cfg_home", "paneladmin_home"]));
        expect(rolesTemporales.get(r.id).estado).toBe("activo");

        const resultado = await pulsar(`paneladmin_rtemp_quitarsi_${r.id}`, { guildId: g, guild });
        expect(texto(resultado)).toContain("Quitado");
        expect(ids(resultado)).toEqual(["paneladmin_rtemp_home"]);
        expect(rolesTemporales.get(r.id).estado).toBe("quitado");

        const yaNo = await pulsar(`paneladmin_rtemp_quitarsi_${r.id}`, { guildId: g, guild });
        expect(texto(yaNo)).toContain("ya no está activo");
        expect(ids(yaNo)).toEqual(["paneladmin_rtemp_home"]);
    });

    test("elecciones y torneo: confirmación V2 con Sí/Cancelar y cancelar vuelve a su sección", async () => {
        const g = nuevoServidor();
        const eleccion = await pulsar("paneladmin_elec_confirmar_cancelar", { guildId: g });
        expect(ids(eleccion)).toEqual(["paneladmin_elec_si_cancelar", "paneladmin_elec_home"]);
        expect(texto(eleccion)).toContain("Cancelar");
        const volverEleccion = await pulsar("paneladmin_elec_home", { guildId: g });
        expect(ids(volverEleccion)).toEqual(
            expect.arrayContaining(["paneladmin_elec_abrir", "paneladmin_elec_canales", "paneladmin_cfg_home"]),
        );

        const torneo = await pulsar("paneladmin_ecox_torneo_cancelar", { guildId: g });
        expect(ids(torneo)).toEqual(["paneladmin_ecox_torneo_cancelar_si", "paneladmin_ecox_home"]);
        expect(texto(torneo)).toContain("Se devuelve la inscripción");
        const volverTorneo = await pulsar("paneladmin_ecox_home", { guildId: g });
        expect(ids(volverTorneo)).toEqual(
            expect.arrayContaining(["paneladmin_ecox_loteria", "paneladmin_ecox_torneo", "paneladmin_cfg_economia"]),
        );
    });

    test("cancelar torneo sin torneo o confirmar un objeto que ya no existe deja mensaje con botones", async () => {
        const g = nuevoServidor();
        const sinTorneo = await pulsar("paneladmin_ecox_torneo_cancelar_si", { guildId: g });
        expect(texto(sinTorneo)).toContain("No hay ningún torneo");
        expect(ids(sinTorneo)).toEqual(expect.arrayContaining(["paneladmin_ecox_loteria", "paneladmin_cfg_economia"]));

        const t = torneos.crear({ guildId: g, porId: ADMIN, juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 }).torneo;
        const cancelado = await pulsar("paneladmin_ecox_torneo_cancelar_si", { guildId: g });
        expect(texto(cancelado)).toContain("Torneo cancelado");
        expect(ids(cancelado)).toEqual(expect.arrayContaining(["paneladmin_ecox_loteria", "paneladmin_cfg_economia"]));
        const otraVez = await pulsar("paneladmin_ecox_torneo_cancelar_si", { guildId: g });
        expect(texto(otraVez)).toContain("No hay ningún torneo");
        expect(ids(otraVez).length).toBeGreaterThan(0);
        expect(adminAudit.listRecent(g, 50).filter((f) => f.action === "settings.torneo.cancelar")).toHaveLength(1);
        expect(t.id).toBeDefined();
    });

    test("sin permiso de admin no se ejecuta ninguna confirmación ni cancelación", async () => {
        const g = nuevoServidor();
        for (const customId of ["paneladmin_levels_cancel", "paneladmin_levels_confirm_reset_1", "paneladmin_ecox_torneo_cancelar_si"]) {
            const i = interaccion({ guildId: g, customId, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.update).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
    });
});
