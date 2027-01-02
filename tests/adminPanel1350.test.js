// 🏛️ Panel admin (#1350): Impuestos, patrimonio, tramos, meta y sueldos por filas en Components V2, con cabecera
// dibujada y vuelta a su sección y al panel. Mismos ids, modales, validaciones, reglas y auditoría; las listas largas
// se paginan sin pasar de 40 componentes ni 4.000 caracteres.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const impuestos = require("../src/systems/impuestos");
const tramos = require("../src/systems/impuestos/tramos");
const sueldos = require("../src/systems/sueldos");
const patrimonio = require("../src/systems/patrimonio");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1350-${++n}`;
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
        message: { id: "msg-1350", flags: FLAG_V2, attachments: [], components: [] },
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
    db.prepare("DELETE FROM config WHERE clave = 'patrimonio'").run();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("Motor de impuestos", () => {
    test("sale por filas en V2 con cabecera dibujada, regla por defecto, meta y vuelta a Config Global y al panel", async () => {
        const g = nuevoServidor();
        const payload = await pulsar("paneladmin_impuestos_home", { guildId: g });
        expect(payload.flags & EPHEMERAL).toBe(0);
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toMatch(/^paneladmin-config-[0-9a-f]+\.png$/);
        const t = texto(payload);
        expect(t).toContain("💰 Bote acumulado");
        expect(t).toContain("Regla `#1`");
        expect(t).toContain("ingreso: general");
        expect(t).toContain("**5 %**");
        expect(t).toContain("→ bote");
        expect(t).toContain("Sin tramos");
        expect(t).toContain("Meta del bote");
        expect(t).toContain("Ninguna fijada.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_impuestos_add",
                "paneladmin_impuestos_toggle",
                "paneladmin_impuestos_remove",
                "paneladmin_impuestos_tramo",
                "paneladmin_impuestos_home",
                "paneladmin_impuestos_patrimonio",
                "paneladmin_impuestos_meta",
                "paneladmin_impuestos_sueldos",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_cfg_home").label).toBe("◀ Config Global");
        expect(boton(payload, "paneladmin_home").label).toBe("◀ Panel principal");
        expect(boton(payload, "paneladmin_impuestos_patrimonio").label).toBe("🏦 Patrimonio");
        expect(boton(payload, "paneladmin_impuestos_sueldos").label).toBe("💼 Sueldos");
        const regla = impuestos.listarReglas(g)[0];
        expect(boton(payload, `paneladmin_impuestos_toggle_${regla.id}`).label).toBe("🔁 Desactivar");
    });

    test("sin reglas muestra el aviso de siempre y conserva los botones", async () => {
        jest.spyOn(impuestos, "asegurarReglaPorDefecto").mockImplementation(() => {});
        jest.spyOn(impuestos, "listarReglas").mockReturnValue([]);
        const payload = await pulsar("paneladmin_impuestos_home");
        expect(texto(payload)).toContain("No hay ninguna regla todavía.");
        expect(ids(payload)).toContain("paneladmin_impuestos_add");
    });

    test("una regla con tramos los enseña en su fila y una regla sin tramos dice «Sin tramos»", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        const id = impuestos.listarReglas(g)[0].id;
        const antes = await pulsar("paneladmin_impuestos_home", { guildId: g });
        expect(texto(antes)).toContain("Sin tramos");
        tramos.ponerTramo(g, id, 1000, 20);
        const despues = await pulsar("paneladmin_impuestos_home", { guildId: g });
        expect(texto(despues)).toContain("desde 1000 🪙: 20 %");
        expect(texto(despues)).not.toContain("Sin tramos");
    });

    test("100 reglas se paginan (también las páginas fuera de rango se ajustan a la última) dentro de los límites", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        for (let i = 0; i < 99; i++) {
            impuestos.anadirRegla(g, { base: i % 2 ? "compra" : "ingreso", porcentaje: (i % 90) + 1, destino: "bote" });
        }
        const reglas = impuestos.listarReglas(g);
        expect(reglas).toHaveLength(100);
        const ultima = reglas.at(-1);
        const payload = await pulsar("paneladmin_impuestos_home_p_99", { guildId: g });
        expect(texto(payload)).toContain(`\`#${ultima.id}\``);
        expect(texto(payload)).toMatch(/Página \d+\/\d+/);
        expect(ids(payload)).toContain("paneladmin_impuestos_add");
    });

    test("los botones abren los mismos formularios de reglas, patrimonio, tramos, meta y sueldo", async () => {
        const g = nuevoServidor();
        const casos = [
            ["paneladmin_impuestos_add", "paneladmin_impuestos_add_modal"],
            ["paneladmin_impuestos_remove", "paneladmin_impuestos_remove_modal"],
            ["paneladmin_impuestos_toggle", "paneladmin_impuestos_toggle_modal"],
            ["paneladmin_impuestos_patrimonio_edit", "paneladmin_impuestos_patrimonio_modal"],
            ["paneladmin_impuestos_exentos", "paneladmin_impuestos_exentos_modal"],
            ["paneladmin_impuestos_tramo", "paneladmin_impuestos_tramo_modal"],
            ["paneladmin_impuestos_meta", "paneladmin_impuestos_meta_modal"],
            ["paneladmin_impuestos_sueldo_fijar", "paneladmin_impuestos_sueldo_modal"],
        ];
        for (const [id, modalId] of casos) {
            const i = interaccion({ customId: id, guildId: g });
            await paneladmin.handleButton(i.client, i);
            expect(i.showModal).toHaveBeenCalledTimes(1);
            expect(i.showModal.mock.calls[0][0].toJSON().custom_id).toBe(modalId);
            expect(i.update).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
    });

    test("el botón de cada regla abre el modal de activar/desactivar con su ID y la acción contraria puestos", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        const regla = impuestos.listarReglas(g)[0];
        const i = interaccion({ customId: `paneladmin_impuestos_toggle_${regla.id}`, guildId: g });
        await paneladmin.handleButton(i.client, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("paneladmin_impuestos_toggle_modal");
        const json = JSON.stringify(modal.components);
        expect(json).toContain(`"value":"${regla.id}"`);
        expect(json).toMatch(/"label":"No","value":"no","default":true/);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        expect(impuestos.listarReglas(g)[0].activo).toBe(true);
    });

    test("una regla o un rol que ya no existen al pulsar su botón avisan sin abrir el modal ni auditar", async () => {
        const g = nuevoServidor();
        const sinRegla = interaccion({ customId: "paneladmin_impuestos_toggle_999999", guildId: g });
        await paneladmin.handleButton(sinRegla.client, sinRegla);
        expect(sinRegla.showModal).not.toHaveBeenCalled();
        const pRegla = ultimo(sinRegla.editReply) || ultimo(sinRegla.update);
        comprobarV2(pRegla);
        expect(texto(pRegla)).toContain("❌ No hay ninguna regla #999999 en este servidor.");

        const sinSueldo = interaccion({ customId: "paneladmin_impuestos_sueldo_edit_rol-borrado", guildId: g });
        await paneladmin.handleButton(sinSueldo.client, sinSueldo);
        expect(sinSueldo.showModal).not.toHaveBeenCalled();
        const pSueldo = ultimo(sinSueldo.editReply) || ultimo(sinSueldo.update);
        comprobarV2(pSueldo);
        expect(texto(pSueldo)).toContain("❌ Ese rol ya no tiene sueldo.");
        expect(auditoria(g, "impuestos.toggle")).toBe(0);
        expect(auditoria(g, "sueldo.fijar")).toBe(0);
    });

    test("tras activar desde la página 2 vuelve a la página de esa regla y el peor caso cabe en 40 componentes", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        for (let i = 0; i < 11; i++) {
            impuestos.anadirRegla(g, { base: "ingreso", porcentaje: (i % 90) + 1, destino: "bote" });
        }
        const reglas = impuestos.listarReglas(g);
        expect(reglas).toHaveLength(12);
        const segunda = await pulsar("paneladmin_impuestos_home_p_1", { guildId: g });
        const pagina2 = reglas.slice(4, 8);
        for (const r of pagina2) expect(ids(segunda)).toContain(`paneladmin_impuestos_toggle_${r.id}`);
        expect(texto(segunda)).toContain("Página 2/3");

        const objetivo = pagina2[0];
        const modal = await formulario(
            "paneladmin_impuestos_toggle_modal",
            { getTextInputValue: () => String(objetivo.id), getRadioGroup: () => "no" },
            { guildId: g },
        );
        expect(texto(modal)).toContain(`Regla #${objetivo.id} desactivada.`);
        expect(texto(modal)).toContain("Página 2/3");
        expect(texto(modal)).toContain(`\`#${objetivo.id}\``);
        expect(impuestos.listarReglas(g).find((r) => r.id === objetivo.id).activo).toBe(false);
        expect(botones(modal).find((b) => b.custom_id === `paneladmin_impuestos_toggle_${objetivo.id}`).label).toBe("🔁 Activar");
        expect(filas(modal)).toHaveLength(3);
        expect((texto(modal).match(/Regla `#/g) || []).length).toBe(4);
        const cuenta = contarLimites(modal);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });

    test("añadir, activar y quitar reglas repintan la pantalla con aviso e idéntica auditoría", async () => {
        const g = nuevoServidor();
        const campos = (valores) => ({
            getTextInputValue: (campo) => valores[campo] ?? "",
            getStringSelectValues: (campo) => [valores[campo] ?? ""],
            getRadioGroup: (campo) => valores[campo] ?? "",
        });
        const creada = await formulario(
            "paneladmin_impuestos_add_modal",
            campos({ base: "compra", porcentaje: "7", destino: "sumidero" }),
            { guildId: g },
        );
        expect(texto(creada)).toMatch(/Regla #\d+ añadida\./);
        expect(ids(creada)).toEqual(expect.arrayContaining(["paneladmin_impuestos_add", "paneladmin_cfg_home"]));
        expect(auditoria(g, "impuestos.add")).toBe(1);
        const nueva = impuestos.listarReglas(g).find((r) => r.base === "compra" && r.porcentaje === 7);
        expect(nueva.destino).toBe("sumidero");

        const apagada = await formulario("paneladmin_impuestos_toggle_modal", campos({ id: String(nueva.id), activo: "no" }), {
            guildId: g,
        });
        expect(texto(apagada)).toContain(`Regla #${nueva.id} desactivada.`);
        expect(auditoria(g, "impuestos.toggle")).toBe(1);

        const borrada = await formulario("paneladmin_impuestos_remove_modal", campos({ id: String(nueva.id) }), { guildId: g });
        expect(texto(borrada)).toContain(`Regla #${nueva.id} borrada.`);
        expect(impuestos.listarReglas(g).some((r) => r.id === nueva.id)).toBe(false);
        expect(auditoria(g, "impuestos.remove")).toBe(1);
    });

    test("quitar o activar una regla con ID inexistente avisa en la pantalla sin auditar", async () => {
        const g = nuevoServidor();
        const campos = (valores) => ({
            getTextInputValue: (campo) => valores[campo] ?? "",
            getRadioGroup: (campo) => valores[campo] ?? "",
        });
        for (const [modalId, valores] of [
            ["paneladmin_impuestos_remove_modal", { id: "999999" }],
            ["paneladmin_impuestos_toggle_modal", { id: "999998", activo: "si" }],
        ]) {
            const payload = await formulario(modalId, campos(valores), { guildId: g });
            expect(texto(payload)).toMatch(/No hay ninguna regla #99999[89]/);
            expect(ids(payload)).toContain("paneladmin_impuestos_add");
        }
        expect(auditoria(g, "impuestos.remove")).toBe(0);
        expect(auditoria(g, "impuestos.toggle")).toBe(0);
    });

    test("los modales de meta y tramo guardan, quitan y repintan con aviso y auditoría", async () => {
        const g = nuevoServidor();
        impuestos.asegurarReglaPorDefecto(g);
        const id = impuestos.listarReglas(g)[0].id;
        const simple = (valores) => ({ getTextInputValue: (campo) => valores[campo] ?? "" });

        const metaFijada = await formulario("paneladmin_impuestos_meta_modal", simple({ meta: "100000", recompensa: "500" }), {
            guildId: g,
        });
        expect(texto(metaFijada)).toContain("Meta fijada");
        expect(texto(metaFijada)).toContain("**100.000** 🪙 → **500** 🪙 por persona");
        expect(auditoria(g, "impuestos.meta.fijar")).toBe(1);

        const metaQuitada = await formulario("paneladmin_impuestos_meta_modal", simple({ meta: "0" }), { guildId: g });
        expect(texto(metaQuitada)).toContain("Meta quitada.");
        expect(texto(metaQuitada)).toContain("Ninguna fijada.");
        expect(auditoria(g, "impuestos.meta.quitar")).toBe(1);

        const tramoPuesto = await formulario(
            "paneladmin_impuestos_tramo_modal",
            simple({ regla: String(id), desde: "10000", porcentaje: "20" }),
            { guildId: g },
        );
        expect(texto(tramoPuesto)).toContain(`Regla #${id}: a partir de 10.000 🪙 paga el 20 %`);
        expect(texto(tramoPuesto)).toContain("desde 10.000 🪙: 20 %");
        expect(auditoria(g, "impuestos.tramo.poner")).toBe(1);

        const tramoQuitado = await formulario(
            "paneladmin_impuestos_tramo_modal",
            simple({ regla: String(id), desde: "10000", porcentaje: "" }),
            { guildId: g },
        );
        expect(texto(tramoQuitado)).toContain("Tramo quitado.");
        expect(auditoria(g, "impuestos.tramo.quitar")).toBe(1);

        const inexistente = await formulario(
            "paneladmin_impuestos_tramo_modal",
            simple({ regla: "999999", desde: "100", porcentaje: "10" }),
            { guildId: g },
        );
        expect(texto(inexistente)).toContain("No hay ninguna regla #999999");
        expect(auditoria(g, "impuestos.tramo.poner")).toBe(1);
    });

    test("si falla el dibujo, la pantalla sale sin imagen con las filas y sus botones", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const payload = await pulsar("paneladmin_impuestos_home");
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("## 🏛️ Motor de impuestos");
        expect(ids(payload)).toEqual(expect.arrayContaining(["paneladmin_impuestos_add", "paneladmin_impuestos_sueldos"]));
    });
});

describe("Impuesto de patrimonio", () => {
    test("sale por filas en V2 con cabecera dibujada y vuelta a Impuestos, Config Global y panel", async () => {
        const g = nuevoServidor();
        const payload = await pulsar("paneladmin_impuestos_patrimonio", { guildId: g });
        expect(payload.files).toHaveLength(1);
        const t = texto(payload);
        expect(t).toContain("Umbral e impuesto");
        expect(t).toContain("Umbral: **50.000** 🪙");
        expect(t).toContain("Impuesto: **1 %** sobre el exceso");
        expect(t).toContain("Interés y ciclo");
        expect(t).toContain("Interés: **0.5 %** sobre el banco");
        expect(t).toContain("Cada **7 días**");
        expect(t).toContain("Destino");
        expect(t).toContain("→ bote");
        expect(t).toContain("Roles exentos del impuesto");
        expect(t).toContain("Ninguno (siguen cobrando el interés)");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_impuestos_patrimonio_edit",
                "paneladmin_impuestos_exentos",
                "paneladmin_impuestos_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_impuestos_home").label).toBe("◀ Impuestos");
    });

    test("editar patrimonio pinta el aviso o el error en la pantalla y conserva la auditoría", async () => {
        const g = nuevoServidor();
        const campos = (valores) => ({
            getTextInputValue: (campo) => valores[campo] ?? "",
            getStringSelectValues: (campo) => [valores[campo] ?? ""],
        });
        const malo = await formulario(
            "paneladmin_impuestos_patrimonio_modal",
            campos({ umbral: "-1", porcentaje: "10", interes: "1", dias: "7", destino: "bote" }),
            { guildId: g },
        );
        expect(texto(malo)).toContain("❌ El umbral tiene que ser un número entero");
        expect(patrimonio.configuracion().umbral).toBe(50000);
        expect(auditoria(g, "impuestos.patrimonio")).toBe(0);

        const bueno = await formulario(
            "paneladmin_impuestos_patrimonio_modal",
            campos({ umbral: "5000", porcentaje: "10", interes: "1", dias: "7", destino: "bote" }),
            { guildId: g },
        );
        expect(texto(bueno)).toContain("Impuesto de patrimonio guardado.");
        expect(texto(bueno)).toContain("Umbral: **5000** 🪙");
        expect(patrimonio.configuracion().umbral).toBe(5000);
        expect(auditoria(g, "impuestos.patrimonio")).toBe(1);
    });

    test("guardar roles exentos los enseña en su fila y repinta patrimonio con aviso", async () => {
        const g = nuevoServidor();
        const payload = await formulario(
            "paneladmin_impuestos_exentos_modal",
            {
                getSelectedRoles: () =>
                    new Map([
                        ["rol-vip", {}],
                        ["rol-mecenas", {}],
                    ]),
            },
            { guildId: g },
        );
        expect(texto(payload)).toContain("Exentos del impuesto: <@&rol-vip> <@&rol-mecenas>.");
        expect(texto(payload)).toContain("<@&rol-vip> <@&rol-mecenas>");
        expect(patrimonio.configuracion().rolesExentos).toEqual(["rol-vip", "rol-mecenas"]);
        expect(auditoria(g, "impuestos.patrimonio.exentos")).toBe(1);
    });
});

describe("Sueldos por rol", () => {
    test("sin sueldos sale el aviso, el botón para fijar y vuelta a Impuestos, Config Global y panel", async () => {
        const g = nuevoServidor();
        const payload = await pulsar("paneladmin_impuestos_sueldos", { guildId: g });
        expect(payload.files).toHaveLength(1);
        expect(texto(payload)).toContain("No hay ningún sueldo.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_impuestos_sueldo_fijar",
                "paneladmin_impuestos_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_impuestos_home").label).toBe("◀ Impuestos");
    });

    test("un sueldo de 0 lo quita, lo audita y repinta la lista; uno positivo sale en su fila", async () => {
        const g = nuevoServidor();
        expect(sueldos.fijar(g, "rol-vip", 200).ok).toBe(true);
        const rol = () => ({ getSelectedRoles: () => new Map([["rol-vip", {}]]) });
        const positivo = await formulario(
            "paneladmin_impuestos_sueldo_modal",
            { ...rol(), getTextInputValue: () => "350" },
            { guildId: g },
        );
        expect(texto(positivo)).toContain("<@&rol-vip>");
        expect(texto(positivo)).toContain("**350** 🪙 al día");
        expect(auditoria(g, "sueldo.fijar")).toBe(1);

        const cero = await formulario("paneladmin_impuestos_sueldo_modal", { ...rol(), getTextInputValue: () => "0" }, { guildId: g });
        expect(texto(cero)).toContain("Sueldo quitado.");
        expect(texto(cero)).toContain("No hay ningún sueldo.");
        expect(sueldos.listar(g)).toEqual([]);
        expect(auditoria(g, "sueldo.fijar")).toBe(2);
    });

    test("80 sueldos con su botón se paginan y una página fuera de rango se ajusta a la última", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 80; i++) {
            const roleId = String(100000000000000000n + BigInt(i));
            expect(sueldos.fijar(g, roleId, i + 1).ok).toBe(true);
        }
        const lista = sueldos.listar(g);
        const primera = await pulsar("paneladmin_impuestos_sueldos", { guildId: g });
        expect(filas(primera)).toHaveLength(2);
        const botonesEditar = botones(primera).filter((b) => b.custom_id.startsWith("paneladmin_impuestos_sueldo_edit_"));
        expect(botonesEditar).toHaveLength(6);
        expect(botonesEditar.map((b) => b.label)).toEqual(Array(6).fill("✏️ Editar"));

        const ultimaPagina = lista.slice(78).map((s) => s.roleId);
        const payload = await pulsar("paneladmin_impuestos_sueldos_p_99", { guildId: g });
        const t = texto(payload);
        for (const roleId of ultimaPagina) expect(t).toContain(`<@&${roleId}>`);
        expect(t).not.toContain(`<@&${lista[0].roleId}>`);
        expect(t).toMatch(/Página 14\/14/);
    });

    test("el botón de cada sueldo abre el modal de fijar sueldo con ese rol y su cantidad puestos", async () => {
        const g = nuevoServidor();
        sueldos.fijar(g, "rol-vip", 350);
        const i = interaccion({ customId: "paneladmin_impuestos_sueldo_edit_rol-vip", guildId: g });
        await paneladmin.handleButton(i.client, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("paneladmin_impuestos_sueldo_modal");
        const json = JSON.stringify(modal.components);
        expect(json).toContain('"id":"rol-vip"');
        expect(json).toContain('"value":"350"');
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
    });
});

describe("mensajes antiguos y permisos", () => {
    const viejo = {
        id: "msg-viejo-1350",
        flags: 0,
        content: "texto viejo",
        embeds: [{ data: { title: "Panel antiguo" } }],
        attachments: [],
    };

    test("un mensaje antiguo pasa a V2 al pulsar Impuestos, Patrimonio o Sueldos y si no se puede editar se abre en privado", async () => {
        for (const [customId, esperado] of [
            ["paneladmin_impuestos_home", "paneladmin_impuestos_add"],
            ["paneladmin_impuestos_patrimonio", "paneladmin_impuestos_patrimonio_edit"],
            ["paneladmin_impuestos_sueldos", "paneladmin_impuestos_sueldo_fijar"],
        ]) {
            const a = interaccion({ customId, message: viejo });
            await paneladmin.handleButton(a.client, a);
            expect(a.deferUpdate).toHaveBeenCalledWith();
            const p = ultimo(a.editReply);
            comprobarV2(p);
            expect(p.flags & EPHEMERAL).toBe(0);
            expect(p.attachments).toEqual([]);
            expect(ids(p)).toContain(esperado);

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
            expect(ids(privado)).toContain(esperado);
            comprobarV2(privado);
        }
    });

    test("un formulario que no viene del mensaje del panel responde en privado V2 tras diferir", async () => {
        const g = nuevoServidor();
        const i = interaccion({
            customId: "paneladmin_impuestos_meta_modal",
            guildId: g,
            isFromMessage: () => false,
            fields: { getTextInputValue: (campo) => ({ meta: "50000", recompensa: "100" })[campo] },
        });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        const p = ultimo(i.editReply);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.flags & EPHEMERAL).toBe(0);
        expect(texto(p)).toContain("Meta fijada");
        expect(ids(p)).toContain("paneladmin_cfg_home");
        comprobarV2(p);
    });

    test("sin permiso de admin no abre pantallas de impuestos ni guarda formularios", async () => {
        const sinPermiso = { has: () => false };
        for (const customId of [
            "paneladmin_impuestos_home",
            "paneladmin_impuestos_patrimonio",
            "paneladmin_impuestos_sueldos",
            "paneladmin_impuestos_add",
        ]) {
            const i = interaccion({ customId, memberPermissions: sinPermiso });
            await paneladmin.handleButton(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
            expect(i.showModal).not.toHaveBeenCalled();
        }
        for (const customId of [
            "paneladmin_impuestos_add_modal",
            "paneladmin_impuestos_patrimonio_modal",
            "paneladmin_impuestos_tramo_modal",
            "paneladmin_impuestos_sueldo_modal",
        ]) {
            const i = interaccion({ customId, memberPermissions: sinPermiso });
            await paneladmin.handleModal(i.client, i);
            expect(i.reply).toHaveBeenCalledWith({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
            expect(i.followUp).not.toHaveBeenCalled();
        }
    });
});
