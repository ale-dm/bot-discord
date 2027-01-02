// Panel admin → Config Global → Duende → Apodos (adminPanel/apodos.js): ver quién tiene qué apodo, añadir (con selector
// de persona y formulario) y quitar, con su auditoría. Los permisos se comprueban por el router del panel
// (commands/admin/paneladmin), que es el que decide quién entra. Usa la BD en memoria real.
const db = require("../src/core/db");
const apodos = require("../src/systems/apodos");
const paneladmin = require("../src/commands/admin/paneladmin");
const { handleApodosButton, handleApodosUserSelect, handleApodosModal } = require("../src/adminPanel/apodos");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { texto, ids, botones } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-apodos-panel-${++n}`;
const ADMIN = { has: (permiso) => permiso === "Administrator" };
const NO_ADMIN = { has: () => false };

function interaccion(extra = {}, { admin = true } = {}) {
    return {
        customId: "",
        guildId: "g-base",
        user: { id: "admin-1", username: "admin", tag: "admin#0001" },
        memberPermissions: admin ? ADMIN : NO_ADMIN,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}

function campos(valores) {
    return { getTextInputValue: (id) => valores[id] ?? "" };
}

const ultimo = (mock) => mock.mock.calls.at(-1)[0];
const auditoria = (guildId, accion) =>
    db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1").get(guildId, accion);

describe("permisos: solo un admin usa el panel de apodos", () => {
    test("un no admin no ve ni cambia nada en el botón de añadir", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_add" }, { admin: false });

        await paneladmin.handleButton({}, i);

        expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        expect(i.reply.mock.calls[0][0].components).toBeUndefined();
    });

    test("un no admin no puede quitar un apodo desde el formulario", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "111111111111111111", "guardado");
        const i = interaccion(
            { guildId: g, customId: "paneladmin_apodos_remove_modal", fields: campos({ apodo: "guardado" }) },
            { admin: false },
        );

        await paneladmin.handleModal({}, i);

        expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        expect(apodos.resolver(g, "guardado")).toBe("111111111111111111");
    });

    test("un admin sí llega al formulario de quitar", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_remove" });

        await paneladmin.handleButton({}, i);

        expect(i.showModal).toHaveBeenCalledTimes(1);
    });
});

describe("pantalla de apodos", () => {
    test("sin apodos lo dice en V2 con sus botones", async () => {
        const i = interaccion({ guildId: nuevoServidor(), customId: "paneladmin_apodos_home" });

        await handleApodosButton(i);

        const payload = ultimo(i.update);
        expect(texto(payload)).toContain("No hay apodos todavía.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_apodos_add",
                "paneladmin_apodos_remove",
                "paneladmin_apodos_home",
                "paneladmin_cfg_duende",
            ]),
        );
    });

    test("lista cada persona en su fila con su nombre, sus apodos y su acción; sin nombre lo indica", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "111111111111111111", "Raúl", true);
        apodos.anadir(g, "111111111111111111", "el marcos");
        apodos.anadir(g, "222222222222222222", "perro");
        const i = interaccion({ guildId: g, customId: "paneladmin_apodos_home" });

        await handleApodosButton(i);

        const payload = ultimo(i.update);
        const t = texto(payload);
        expect(t).toContain("<@111111111111111111>");
        expect(t).toContain("**Raúl**");
        expect(t).toContain("el marcos");
        expect(t).toContain("<@222222222222222222>");
        expect(t).toContain("**(sin nombre)**");
        expect(t).toContain("perro");
        expect(ids(payload)).toContain("paneladmin_apodos_row_111111111111111111");
        expect(ids(payload)).toContain("paneladmin_apodos_row_222222222222222222");
    });

    test("una lista muy larga se pagina entera, sin cortar ni perder a nadie", async () => {
        const g = nuevoServidor();
        for (let k = 0; k < 200; k++) {
            const id = String(100000000000000000 + k);
            apodos.anadir(g, id, `Persona con un nombre bastante largo ${k}`, true);
            apodos.anadir(g, id, `apodo muy largo número ${k} para llenar la pantalla`);
        }
        const textos = [];
        for (let pagina = 0; pagina < 80; pagina++) {
            const i = interaccion({ guildId: g, customId: `paneladmin_apodos_home_p_${pagina}` });
            expect(await handleApodosButton(i)).toBe(true);
            const payload = ultimo(i.update);
            const t = texto(payload);
            expect(t.length).toBeLessThanOrEqual(4000);
            expect(t.endsWith("\n…")).toBe(false);
            textos.push(t);
            const siguiente = botones(payload).find((b) => b.label === "▶" && !b.disabled);
            if (!siguiente) break;
        }
        const todo = textos.join("\n");
        expect(textos.length).toBeGreaterThan(1);
        expect(todo).toContain(`<@${String(100000000000000000 + 0)}>`);
        expect(todo).toContain(`<@${String(100000000000000000 + 199)}>`);
        expect(todo).toContain("Apodos recortados en la lista");
        expect(todo).toContain("… y ");
    });

    test("muchos apodos en una persona avisan del recorte y el detalle los muestra todos", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "123123123123123123", "Principal", true);
        for (let k = 0; k < 60; k++) apodos.anadir(g, "123123123123123123", `apodo número ${String(k).padStart(2, "0")}`);
        const lista = interaccion({ guildId: g, customId: "paneladmin_apodos_home" });
        await handleApodosButton(lista);
        const payload = ultimo(lista.update);
        expect(texto(payload)).toContain("Apodos recortados en la lista");
        expect(ids(payload)).toContain("paneladmin_apodos_ver_123123123123123123");
        expect(ids(payload)).not.toContain("paneladmin_apodos_row_123123123123123123");

        const ver = interaccion({ guildId: g, customId: "paneladmin_apodos_ver_123123123123123123" });
        await handleApodosButton(ver);
        const detalle = texto(ultimo(ver.update));
        expect(detalle).toContain("apodo número 00");
        expect(detalle).toContain("apodo número 59");
    });

    test("el botón de refrescar vuelve a pintar la pantalla con sus botones", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_home" });

        await handleApodosButton(i);

        expect(ids(ultimo(i.update))).toEqual(
            expect.arrayContaining([
                "paneladmin_apodos_add",
                "paneladmin_apodos_remove",
                "paneladmin_apodos_home",
                "paneladmin_cfg_duende",
            ]),
        );
    });
});

describe("botones de añadir y quitar", () => {
    test("añadir pide primero a la persona con un selector, en privado", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_add" });

        await handleApodosButton(i);

        const respuesta = ultimo(i.reply);
        expect(ids(respuesta)).toEqual(expect.arrayContaining(["paneladmin_apodos_add_select", "paneladmin_apodos_home"]));
        expect(respuesta.flags & FLAG_V2).toBe(FLAG_V2);
        expect(respuesta.flags & 64).toBe(64);
    });

    test("quitar abre el formulario con el campo del apodo", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_remove" });

        await handleApodosButton(i);

        const modal = ultimo(i.showModal);
        expect(modal.data.custom_id).toBe("paneladmin_apodos_remove_modal");
        expect(modal.components[0].components[0].data.custom_id).toBe("apodo");
    });

    test("un botón que no es de apodos no lo gestiona este módulo", async () => {
        expect(await handleApodosButton(interaccion({ customId: "paneladmin_otra_cosa" }))).toBe(false);
    });
});

describe("selector de persona", () => {
    test("al elegir a alguien abre el formulario del apodo con el ID de esa persona", async () => {
        const i = interaccion({ customId: "paneladmin_apodos_add_select", values: ["333333333333333333"] });

        expect(await handleApodosUserSelect(i)).toBe(true);

        const modal = ultimo(i.showModal);
        expect(modal.data.custom_id).toBe("paneladmin_apodos_add_modal_333333333333333333");
        const campos_ = modal.components.map((f) => f.components[0].data.custom_id);
        expect(campos_).toEqual(["apodo", "principal"]);
    });

    test("ignora otros selectores", async () => {
        expect(await handleApodosUserSelect(interaccion({ customId: "otro", values: ["1"] }))).toBe(false);
    });
});

describe("formulario de quitar apodo", () => {
    test("pedir quitar muestra confirmación; al confirmar lo quita, avisa y lo audita", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "444444444444444444", "coneyo");
        const i = interaccion({ guildId: g, customId: "paneladmin_apodos_remove_modal", fields: campos({ apodo: "  Coneyo " }) });

        expect(await handleApodosModal(i)).toBe(true);
        const confirmacion = ultimo(i.reply);
        expect(apodos.resolver(g, "coneyo")).toBe("444444444444444444");
        expect(texto(confirmacion)).toContain("¿Quitar **Coneyo** de <@444444444444444444>?");
        expect(auditoria(g, "duende.apodo.remove")).toBeUndefined();
        const confirmarId = ids(confirmacion).find((id) => id.startsWith("paneladmin_apodos_rmsi_"));

        const conf = interaccion({ guildId: g, customId: confirmarId });
        expect(await handleApodosButton(conf)).toBe(true);
        expect(apodos.resolver(g, "coneyo")).toBeNull();
        expect(texto(ultimo(conf.update))).toContain('Quitado "Coneyo" de <@444444444444444444>.');
        expect(ids(ultimo(conf.update))).toContain("paneladmin_apodos_home");
        expect(JSON.parse(auditoria(g, "duende.apodo.remove").details)).toEqual({
            apodo: "Coneyo",
            discordId: "444444444444444444",
        });
        const veces = db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(g, "duende.apodo.remove").n;

        const otraVez = interaccion({ guildId: g, customId: confirmarId });
        await handleApodosButton(otraVez);
        expect(texto(ultimo(otraVez.update))).not.toContain("Quitado");
        expect(db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(g, "duende.apodo.remove").n).toBe(
            veces,
        );
    });

    test("un apodo que no existe no toca nada y avisa con vuelta", async () => {
        const g = nuevoServidor();
        const i = interaccion({ guildId: g, customId: "paneladmin_apodos_remove_modal", fields: campos({ apodo: "fantasma" }) });

        await handleApodosModal(i);

        const payload = ultimo(i.reply);
        expect(texto(payload)).toContain('No hay ningún apodo "fantasma".');
        expect(ids(payload)).toContain("paneladmin_apodos_home");
        expect(auditoria(g, "duende.apodo.remove")).toBeUndefined();
    });
});

describe("formulario de añadir apodo", () => {
    function formulario(id, { apodo = "", principal = "" } = {}) {
        return interaccion({ customId: id, fields: campos({ apodo, principal }) });
    }

    test("sin nombre de apodo (o solo espacios) avisa y no guarda", async () => {
        const g = nuevoServidor();
        const i = formulario("paneladmin_apodos_add_modal_555555555555555555", { apodo: "   " });
        i.guildId = g;

        await handleApodosModal(i);

        expect(texto(ultimo(i.reply))).toContain("❌ Apodo vacío.");
        expect(apodos.resolver(g, "algo")).toBeNull();
    });

    test("un apodo nuevo se guarda sin ser principal por defecto", async () => {
        const g = nuevoServidor();
        const i = formulario("paneladmin_apodos_add_modal_555555555555555555", { apodo: "coneyo" });
        i.guildId = g;

        await handleApodosModal(i);

        expect(apodos.resolver(g, "coneyo")).toBe("555555555555555555");
        expect(apodos.nombreDe(g, "555555555555555555")).toBeNull();
        expect(texto(ultimo(i.reply))).toContain('"coneyo" → <@555555555555555555>.');
    });

    test.each(["sí", "Si", "y", "YES", "1"])(
        "con «%s» en principal el apodo es el nombre con el que llama el Duende",
        async (respuesta) => {
            const g = nuevoServidor();
            const i = formulario("paneladmin_apodos_add_modal_555555555555555555", { apodo: "Raúl", principal: respuesta });
            i.guildId = g;

            await handleApodosModal(i);

            expect(apodos.nombreDe(g, "555555555555555555")).toBe("Raúl");
            expect(texto(ultimo(i.reply))).toContain("(su nombre)");
            expect(JSON.parse(auditoria(g, "duende.apodo.add").details)).toMatchObject({ principal: true });
        },
    );

    test.each(["no", "quizá", "si, claro"])("con «%s» en principal no es el nombre", async (respuesta) => {
        const g = nuevoServidor();
        const i = formulario("paneladmin_apodos_add_modal_555555555555555555", { apodo: "perro", principal: respuesta });
        i.guildId = g;

        await handleApodosModal(i);

        expect(apodos.nombreDe(g, "555555555555555555")).toBeNull();
        expect(texto(ultimo(i.reply))).not.toContain("(su nombre)");
    });

    test("si el apodo ya era de otra persona, lo cambia y lo dice", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "666666666666666666", "perro");
        const i = formulario("paneladmin_apodos_add_modal_777777777777777777", { apodo: "perro" });
        i.guildId = g;

        await handleApodosModal(i);

        expect(apodos.resolver(g, "perro")).toBe("777777777777777777");
        expect(texto(ultimo(i.reply))).toContain("Antes era de <@666666666666666666>.");
        expect(JSON.parse(auditoria(g, "duende.apodo.add").details)).toMatchObject({ antesDe: "666666666666666666" });
    });

    test("un apodo de más de 60 caracteres se recorta antes de guardarlo", async () => {
        const g = nuevoServidor();
        const largo = "a".repeat(80);
        const i = formulario("paneladmin_apodos_add_modal_555555555555555555", { apodo: largo });
        i.guildId = g;

        await handleApodosModal(i);

        const guardado = apodos.listar(g)[0].apodo;
        expect(guardado).toHaveLength(60);
    });

    test("un formulario que no es de apodos no lo gestiona este módulo", async () => {
        expect(await handleApodosModal(interaccion({ customId: "paneladmin_otro_modal" }))).toBe(false);
    });
});
