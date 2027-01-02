// Panel admin → Banco (#238, #1347): la portada por filas, modificar saldos (solo destinos válidos y cantidad
// entera), resetear o borrar el historial con confirmación y vuelta, buscar usuario e historial global. Todo en
// Components V2 dentro del mensaje del panel o en una respuesta privada de formulario; ids, operaciones y auditoría
// siguen igual.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const paneladmin = require("../src/commands/admin/paneladmin");
const { handleBankButton, handleBankModal, handleBankUserSelect } = require("../src/adminPanel/bank");
const { buildIntermedia } = require("../src/adminPanel/intermedias");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects } = require("./helpers/v2");

const G = "g-admin-banco";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const uid = () => `ban-${++n}`;

function alguien(saldo = 500, enMano = 300, negro = 40) {
    const id = uid();
    db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, ?, ?, ?)").run(id, saldo, enMano, negro);
    return id;
}
const fila = (id) => db.prepare("SELECT saldo, enMano, negro FROM banco WHERE userId = ?").get(id);
const auditoria = (accion) => db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(G, accion).n;

function interaccion(extra = {}) {
    return {
        customId: "",
        guildId: G,
        guild: {
            id: G,
            name: "Bosque Encantado",
            members: { fetch: jest.fn(async () => null), cache: { find: () => undefined } },
        },
        user: { id: "admin-1", username: "admin", tag: "admin#0001" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        message: { id: "msg-banco", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => false,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}
const ultimo = (mock) => mock.mock.calls.at(-1)?.[0];

function comprobarLimites(payload) {
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
}

beforeEach(() => {
    db.prepare("DELETE FROM historial").run();
    db.prepare("DELETE FROM banco").run();
    db.prepare("DELETE FROM admin_audit WHERE guildId = ?").run(G);
});

describe("portada del banco", () => {
    test("la portada lista las 5 acciones, el resumen de totales, Economía y depósito y la vuelta", () => {
        db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES ('p-u1', 1200, 350, 0)").run();
        const payload = buildIntermedia("paneladmin_bank_home", { gremio: "Bosque Encantado" });
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_bank_modificar",
                "paneladmin_bank_resetear",
                "paneladmin_bank_borrarhistorial",
                "paneladmin_bank_historialglobal",
                "paneladmin_bank_buscarusuario",
                "paneladmin_cfg_economia",
                "paneladmin_home",
            ]),
        );
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_cfg_economia").label).toContain("Economía y depósito");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_home").label).toBe("◀ Panel principal");
        expect(texto(payload)).toContain("📊 Resumen del banco");
        expect(texto(payload)).toContain("Usuarios banco: 1");
        comprobarLimites(payload);
    });
});

describe("botones del panel de banco", () => {
    test("modificar, resetear y borrar historial editan el panel con su prompt, selector y vuelta al banco", async () => {
        const casos = [
            ["paneladmin_bank_modificar", "paneladmin_bank_modificar_select"],
            ["paneladmin_bank_resetear", "paneladmin_bank_resetear_select"],
            ["paneladmin_bank_borrarhistorial", "paneladmin_bank_borrarhistorial_select"],
        ];
        for (const [id, selectId] of casos) {
            const i = interaccion({ customId: id });
            expect(await handleBankButton(i)).toBe(true);
            expect(i.reply).not.toHaveBeenCalled();
            const p = ultimo(i.update);
            expect(p.flags & FLAG_V2).toBe(FLAG_V2);
            expect(p.flags & EPHEMERAL).toBe(0);
            expect(p.content).toBeNull();
            expect(p.embeds).toEqual([]);
            expect(selects(p)[0].custom_id).toBe(selectId);
            expect(ids(p)).toEqual(expect.arrayContaining([selectId, "paneladmin_bank_home"]));
            expect(ids(p).filter((x) => x === "paneladmin_bank_home")).toHaveLength(1);
            comprobarLimites(p);
        }
    });

    test("cancelar cierra la acción en V2 y deja volver al banco", async () => {
        const i = interaccion({ customId: "paneladmin_cancel" });
        expect(await handleBankButton(i)).toBe(true);
        const p = ultimo(i.update);
        expect(texto(p)).toContain("Acción cancelada");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
    });

    test("buscar usuario abre el formulario sin tocar el mensaje", async () => {
        const i = interaccion({ customId: "paneladmin_bank_buscarusuario" });
        expect(await handleBankButton(i)).toBe(true);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("el historial global pagina en V2 con vuelta al banco y sigue auditando solo al abrirlo", async () => {
        const u = alguien();
        for (let k = 0; k < 12; k++) {
            db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'otro')").run(
                u,
                new Date(Date.now() - k * 1000).toISOString(),
                `movimiento ${k}`,
                k % 2 ? 10 : -10,
            );
        }
        const primera = interaccion({ customId: "paneladmin_bank_historialglobal" });
        await handleBankButton(primera);
        const p1 = ultimo(primera.update);
        expect(texto(p1)).toMatch(/Página 1\/2/);
        expect(texto(p1)).toContain("movimiento 0");
        expect(ids(p1)).toEqual(expect.arrayContaining(["paneladmin_bank_historialglobal_page_1", "paneladmin_bank_home"]));
        comprobarLimites(p1);
        const segunda = interaccion({ customId: "paneladmin_bank_historialglobal_page_1" });
        await handleBankButton(segunda);
        const p2 = ultimo(segunda.update);
        expect(texto(p2)).toMatch(/Página 2\/2/);
        expect(ids(p2)).toContain("paneladmin_bank_home");
        expect(ids(p2)).not.toContain("paneladmin_bank_historialglobal_page_2");
        expect(auditoria("consulta.historial_global")).toBe(1);
    });

    test("el historial global vacío se ve sin movimientos y con vuelta al banco", async () => {
        const i = interaccion({ customId: "paneladmin_bank_historialglobal" });
        await handleBankButton(i);
        const p = ultimo(i.update);
        expect(texto(p)).toContain("Sin movimientos.");
        expect(ids(p)).toContain("paneladmin_bank_home");
    });

    test("confirmar el reseteo deja la cuenta como nueva, lo audita y muestra el resultado con vuelta", async () => {
        const u = alguien(9000, 9000, 9000);
        const i = interaccion({ customId: `paneladmin_bank_confirm_reset_${u}` });
        await handleBankButton(i);
        expect(fila(u)).toEqual({ saldo: 0, enMano: dinero.INICIAL, negro: 0 });
        expect(auditoria("bank.user.reset")).toBeGreaterThan(0);
        const p = ultimo(i.update);
        expect(texto(p)).toContain("Usuario reseteado");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
        expect(ids(p).some((x) => x.startsWith("paneladmin_bank_confirm_"))).toBe(false);
    });

    test("confirmar el borrado de historial lo borra, lo audita y muestra el resultado con vuelta", async () => {
        const u = alguien();
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'x', 1, 'otro')").run(
            u,
            new Date().toISOString(),
        );
        const i = interaccion({ customId: `paneladmin_bank_confirm_borrar_${u}` });
        await handleBankButton(i);
        expect(db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ?").get(u).n).toBe(0);
        expect(auditoria("bank.history.clear")).toBeGreaterThan(0);
        const p = ultimo(i.update);
        expect(texto(p)).toContain("Historial borrado");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
    });

    test("pulsar confirmar dos veces mantiene la regla de hoy (repite la operación) y el resultado ya no trae confirmar", async () => {
        const u = alguien(9000, 9000, 9000);
        await handleBankButton(interaccion({ customId: `paneladmin_bank_confirm_reset_${u}` }));
        const primera = auditoria("bank.user.reset");
        const segundo = interaccion({ customId: `paneladmin_bank_confirm_reset_${u}` });
        expect(await handleBankButton(segundo)).toBe(true);
        expect(fila(u)).toEqual({ saldo: 0, enMano: dinero.INICIAL, negro: 0 });
        expect(auditoria("bank.user.reset")).toBe(primera + 1);
        expect(ids(ultimo(segundo.update))).toEqual(["paneladmin_bank_home"]);
    });
});

describe("selectores de usuario", () => {
    test("elegir a quien modificar abre el formulario de saldo", async () => {
        const i = interaccion({ customId: "paneladmin_bank_modificar_select", values: ["123"] });
        await handleBankUserSelect(i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
    });

    test("elegir a quien resetear o borrar pide confirmación V2 con sí, cancelar y vuelta", async () => {
        for (const [id, prefijo] of [
            ["paneladmin_bank_resetear_select", "paneladmin_bank_confirm_reset_"],
            ["paneladmin_bank_borrarhistorial_select", "paneladmin_bank_confirm_borrar_"],
        ]) {
            const i = interaccion({ customId: id, values: ["123"] });
            await handleBankUserSelect(i);
            const p = ultimo(i.update);
            expect(p.flags & FLAG_V2).toBe(FLAG_V2);
            expect(ids(p)).toEqual(expect.arrayContaining([`${prefijo}123`, "paneladmin_cancel", "paneladmin_bank_home"]));
            const etiquetas = botones(p).map((b) => b.label);
            expect(etiquetas).toEqual(expect.arrayContaining(["✅ Sí", "❌ Cancelar", "◀ Banco"]));
            expect(texto(p)).toContain("<@123>");
            comprobarLimites(p);
        }
    });
});

describe("formulario de saldo", () => {
    function formulario(u, cantidad, tipo) {
        return interaccion({
            customId: `paneladmin_bank_modificar_modal_${u}`,
            fields: {
                getTextInputValue: (c) => (c === "cantidad" ? String(cantidad) : tipo),
                getStringSelectValues: () => [tipo],
            },
        });
    }

    test("suma al destino elegido: efectivo, banco o dinero negro y responde en V2 con vuelta", async () => {
        const u = alguien(500, 300, 40);
        await handleBankModal(formulario(u, 100, "efectivo"));
        expect(fila(u).enMano).toBe(400);
        await handleBankModal(formulario(u, 50, "banco"));
        expect(fila(u).saldo).toBe(550);
        const ultima = formulario(u, -10, "negro");
        await handleBankModal(ultima);
        expect(fila(u).negro).toBe(30);
        expect(auditoria("bank.balance.modify")).toBe(3);
        const p = ultimo(ultima.reply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("Saldo actualizado");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
    });

    test("una persona sin cuenta la crea con el dinero inicial antes de modificarle el saldo", async () => {
        const u = uid();
        expect(fila(u)).toBeUndefined();
        const i = formulario(u, 100, "efectivo");
        await handleBankModal(i);
        expect(fila(u)).toEqual({ saldo: 0, enMano: dinero.INICIAL + 100, negro: 0 });
        expect(db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ?").get(u).n).toBe(1);
        expect(texto(ultimo(i.reply))).toContain("Saldo actualizado");
    });

    test("un destino que no existe no cambia nada y lo dice en V2 con vuelta", async () => {
        const u = alguien(500, 300, 40);
        const i = formulario(u, 100, "tarjeta");
        await handleBankModal(i);
        expect(fila(u)).toEqual({ saldo: 500, enMano: 300, negro: 40 });
        const p = ultimo(i.reply);
        expect(texto(p)).toContain("Tipo inválido");
        expect(ids(p)).toContain("paneladmin_bank_home");
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
    });

    test("una cantidad no numérica no cambia nada y lo avisa en V2 con vuelta", async () => {
        const u = alguien(500, 300, 40);
        const i = formulario(u, "muchas", "efectivo");
        await handleBankModal(i);
        expect(fila(u)).toEqual({ saldo: 500, enMano: 300, negro: 40 });
        expect(auditoria("bank.balance.modify")).toBe(0);
        const p = ultimo(i.reply);
        expect(texto(p)).toContain("Cantidad inválida");
        expect(ids(p)).toContain("paneladmin_bank_home");
    });

    test("buscar por ID encuentra a la persona y muestra su saldo y movimientos en V2", async () => {
        const id = "12345678901234567";
        db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, 777, 111, 22)").run(id);
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Premio', 25, 'otro')").run(
            id,
            new Date().toISOString(),
        );
        const i = interaccion({
            customId: "paneladmin_bank_buscarusuario_modal",
            fields: { getSelectedUsers: () => new Map([[id, {}]]) },
        });
        i.guild.members.fetch = jest.fn(async () => ({ id, user: { tag: "x#1", username: "x" } }));
        await handleBankModal(i);
        const p = ultimo(i.reply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("🔎 x#1");
        expect(texto(p)).toContain("Efectivo: **111**");
        expect(texto(p)).toContain("Banco: **777**");
        expect(texto(p)).toContain("Dinero negro: **22**");
        expect(texto(p)).toContain("Premio (+25)");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
        expect(auditoria("consulta.buscar_usuario")).toBe(1);
    });

    test("una persona sin cuenta se muestra con su aviso y vuelta, sin romperse", async () => {
        const id = "12345678901234568";
        const i = interaccion({
            customId: "paneladmin_bank_buscarusuario_modal",
            fields: { getSelectedUsers: () => new Map([[id, {}]]) },
        });
        i.guild.members.fetch = jest.fn(async () => ({ id, user: { tag: "sin-cuenta#1", username: "sin-cuenta" } }));
        await handleBankModal(i);
        const p = ultimo(i.reply);
        expect(texto(p)).toContain("Sin datos bancarios.");
        expect(ids(p)).toContain("paneladmin_bank_home");
    });

    test("un usuario que no existe avisa en V2 con vuelta", async () => {
        const i = interaccion({
            customId: "paneladmin_bank_buscarusuario_modal",
            fields: { getSelectedUsers: () => new Map([["11111111111111111", {}]]) },
        });
        i.guild.members.fetch = async () => null;
        await handleBankModal(i);
        const p = ultimo(i.reply);
        expect(texto(p)).toContain("Usuario no encontrado");
        expect(ids(p)).toContain("paneladmin_bank_home");
    });
});

describe("mensajes antiguos, formularios y permisos", () => {
    function interaccionPanel(extra = {}) {
        return interaccion({
            client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
            deferReply: jest.fn(async () => {}),
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
            ...extra,
        });
    }

    test("un mensaje antiguo del panel pasa a V2 limpio al pulsar una acción del banco y si no se puede editar se abre en privado", async () => {
        const viejo = {
            id: "msg-viejo",
            flags: 0,
            content: "texto viejo",
            embeds: [{ data: { title: "Panel antiguo" } }],
            attachments: [],
        };
        const a = interaccionPanel({ customId: "paneladmin_bank_modificar", message: viejo });
        await paneladmin.handleButton(a.client, a);
        expect(a.deferUpdate).toHaveBeenCalledWith();
        const p1 = ultimo(a.editReply);
        expect(p1.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p1.flags & EPHEMERAL).toBe(0);
        expect(p1.content).toBeNull();
        expect(p1.embeds).toEqual([]);
        expect(p1.attachments).toEqual([]);
        expect(ids(p1)).toEqual(expect.arrayContaining(["paneladmin_bank_modificar_select", "paneladmin_bank_home"]));
        comprobarLimites(p1);

        const b = interaccionPanel({
            customId: "paneladmin_bank_modificar",
            message: viejo,
            editReply: jest.fn(async () => {
                throw new Error("Cannot edit message");
            }),
        });
        await paneladmin.handleButton(b.client, b);
        const privado = ultimo(b.followUp);
        expect(privado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(ids(privado)).toContain("paneladmin_bank_home");
        comprobarLimites(privado);
    });

    test("un mensaje antiguo de confirmación en embed se convierte a V2 al confirmar o cancelar", async () => {
        const u = alguien(2000, 2000, 50);
        const viejo = {
            id: "msg-confirm-viejo",
            flags: 0,
            content: "",
            embeds: [{ data: { title: "¿Confirmar reseteo?" } }],
            attachments: [],
        };
        const i = interaccionPanel({ customId: `paneladmin_bank_confirm_reset_${u}`, message: viejo });
        await paneladmin.handleButton(i.client, i);
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.content).toBeNull();
        expect(p.embeds).toEqual([]);
        expect(p.attachments).toEqual([]);
        expect(texto(p)).toContain("Usuario reseteado");
        expect(ids(p)).toContain("paneladmin_bank_home");
        expect(fila(u).enMano).toBe(dinero.INICIAL);

        const cancelar = interaccionPanel({ customId: "paneladmin_cancel", message: viejo });
        await paneladmin.handleButton(cancelar.client, cancelar);
        const c = ultimo(cancelar.editReply);
        expect(c.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(c)).toContain("Acción cancelada");
        expect(ids(c)).toContain("paneladmin_bank_home");
    });

    test("la respuesta de un formulario sale en privado V2 con vuelta tras diferir", async () => {
        const id = "12345678901234569";
        db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, 10, 20, 30)").run(id);
        const i = interaccionPanel({
            customId: "paneladmin_bank_buscarusuario_modal",
            isFromMessage: () => false,
            fields: { getSelectedUsers: () => new Map([[id, {}]]) },
            guild: {
                id: G,
                name: "Bosque Encantado",
                members: { fetch: jest.fn(async () => ({ id, user: { tag: "x#9", username: "x9" } })), cache: { find: () => undefined } },
            },
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(p.content).toBeNull();
        expect(p.embeds).toEqual([]);
        expect(texto(p)).toContain("Efectivo: **20**");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
    });

    test("los formularios abiertos desde el panel pintan el resultado de saldo en el mismo mensaje", async () => {
        const u = alguien(500, 300, 40);
        const i = interaccionPanel({
            customId: `paneladmin_bank_modificar_modal_${u}`,
            isFromMessage: () => true,
            fields: { getTextInputValue: (c) => (c === "cantidad" ? "100" : "efectivo"), getStringSelectValues: () => ["efectivo"] },
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.deferReply).not.toHaveBeenCalled();
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(p.content).toBeNull();
        expect(p.embeds).toEqual([]);
        expect(texto(p)).toContain("Saldo actualizado");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
        expect(fila(u).enMano).toBe(400);
        expect(auditoria("bank.balance.modify")).toBe(1);
    });

    test("buscar usuario desde el panel pinta la ficha o el error en el mismo mensaje", async () => {
        const id = "12345678901234571";
        db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, 777, 111, 22)").run(id);
        const i = interaccionPanel({
            customId: "paneladmin_bank_buscarusuario_modal",
            isFromMessage: () => true,
            fields: { getSelectedUsers: () => new Map([[id, {}]]) },
        });
        i.guild.members.fetch = jest.fn(async () => ({ id, user: { tag: "x#7", username: "x" } }));
        await paneladmin.handleModal(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(i.reply).not.toHaveBeenCalled();
        const p = ultimo(i.editReply);
        expect(texto(p)).toContain("🔎 x#7");
        expect(texto(p)).toContain("Efectivo: **111**");
        expect(ids(p)).toEqual(["paneladmin_bank_home"]);
        expect(auditoria("consulta.buscar_usuario")).toBe(1);

        const no = interaccionPanel({
            customId: "paneladmin_bank_buscarusuario_modal",
            isFromMessage: () => true,
            fields: { getSelectedUsers: () => new Map([["11111111111111112", {}]]) },
        });
        no.guild.members.fetch = jest.fn(async () => null);
        await paneladmin.handleModal(no.client, no);
        expect(no.reply).not.toHaveBeenCalled();
        const error = ultimo(no.editReply);
        expect(texto(error)).toContain("Usuario no encontrado");
        expect(ids(error)).toEqual(["paneladmin_bank_home"]);
    });

    test("si falla al editar el panel tras modificar saldo, la operación no se repite y el resultado sale en privado", async () => {
        const u = alguien(500, 300, 40);
        const i = interaccionPanel({
            customId: `paneladmin_bank_modificar_modal_${u}`,
            isFromMessage: () => true,
            fields: { getTextInputValue: (c) => (c === "cantidad" ? "100" : "efectivo"), getStringSelectValues: () => ["efectivo"] },
            editReply: jest.fn(async () => {
                throw new Error("Cannot edit message");
            }),
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const p = ultimo(i.followUp);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(texto(p)).toContain("Saldo actualizado");
        expect(ids(p)).toContain("paneladmin_bank_home");
        expect(fila(u).enMano).toBe(400);
        expect(auditoria("bank.balance.modify")).toBe(1);
        expect(db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ?").get(u).n).toBe(1);
    });

    test("si el mensaje del panel ya no se puede editar, el resultado del formulario se abre en privado", async () => {
        const u = alguien(500, 300, 40);
        const i = interaccionPanel({
            customId: `paneladmin_bank_modificar_modal_${u}`,
            isFromMessage: () => true,
            fields: { getTextInputValue: (c) => (c === "cantidad" ? "100" : "efectivo"), getStringSelectValues: () => ["efectivo"] },
            deferUpdate: jest.fn(async () => {
                throw new Error("Unknown Message");
            }),
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(p)).toContain("Saldo actualizado");
        expect(ids(p)).toContain("paneladmin_bank_home");
        expect(fila(u).enMano).toBe(400);
        expect(auditoria("bank.balance.modify")).toBe(1);
    });

    test("sin permiso de admin no ejecuta acciones del banco", async () => {
        const sinPermiso = { has: () => false };
        const i = interaccionPanel({ customId: "paneladmin_bank_resetear", memberPermissions: sinPermiso });
        await paneladmin.handleButton(i.client, i);
        expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
    });

    test("el botón Economía y depósito abre la pantalla de ajustes en V2 y vuelve a la portada y al banco", async () => {
        const i = interaccionPanel({ customId: "paneladmin_cfg_economia" });
        await paneladmin.handleButton(i.client, i);
        const p = ultimo(i.editReply) || ultimo(i.update);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(p)).toContain("Economía");
        expect(texto(p)).toContain("Seguro");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_economia_seguro_edit",
                "paneladmin_cfg_economia_deposito_edit",
                "paneladmin_ecox_home",
                "paneladmin_bank_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        comprobarLimites(p);
    });
});

describe("límites con textos largos", () => {
    test("la ficha de búsqueda y el historial global caben en 40 componentes y 4.000 caracteres", async () => {
        const id = "12345678901234570";
        db.prepare("INSERT INTO banco (userId, saldo, enMano, negro) VALUES (?, 777, 111, 22)").run(id);
        const largo = "Movimiento con una descripción larguísima ".repeat(12);
        for (let k = 0; k < 12; k++) {
            db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'otro')").run(
                id,
                new Date(Date.now() - k * 1000).toISOString(),
                `${k} ${largo}`,
                k % 2 ? 10 : -10,
            );
        }
        const busqueda = interaccion({
            customId: "paneladmin_bank_buscarusuario_modal",
            fields: { getSelectedUsers: () => new Map([[id, {}]]) },
        });
        busqueda.guild.members.fetch = jest.fn(async () => ({ id, user: { tag: "largo#1", username: "largo" } }));
        await handleBankModal(busqueda);
        comprobarLimites(ultimo(busqueda.reply));

        const historial = interaccion({ customId: "paneladmin_bank_historialglobal" });
        await handleBankButton(historial);
        comprobarLimites(ultimo(historial.update));
    });
});
