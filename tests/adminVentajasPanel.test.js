// Panel admin → Niveles → 🎁 Ventajas (#789): ver los escalones, cambiarlos por ventaja, validar y volver a los de
// por defecto. Usa la BD en memoria real (ventajas + admin_audit).
const db = require("../src/core/db");
const ventajas = require("../src/systems/ventajas");
const { boton, modal, selectTexto } = require("../src/adminPanel/niveles/ventajas");

const G = "g-panel-ventajas";

function interaccion(extra = {}) {
    return {
        customId: "",
        guildId: G,
        user: { id: "admin-ventajas" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        values: [],
        fields: { getTextInputValue: () => "" },
        ...extra,
    };
}

const ultimo = (mock) => mock.mock.calls.at(-1)[0];
const auditoria = () => db.prepare("SELECT action, details FROM admin_audit WHERE guildId = ? ORDER BY id").all(G);

test("la pantalla lista todas las ventajas con sus escalones y abre el selector", async () => {
    const i = interaccion({ customId: "paneladmin_levels_ventajas" });
    expect(await boton(i)).toBe(true);
    const payload = ultimo(i.update);
    expect(payload.embeds[0].data.title).toBe("🎁 Ventajas por nivel");
    expect(payload.embeds[0].data.description).toContain("Duración de /conectar");
    expect(payload.embeds[0].data.description).toContain("12:240 (4 horas)");
    const menu = payload.components[0].components[0].toJSON();
    expect(menu.custom_id).toBe("paneladmin_levels_ventaja_sel");
    expect(menu.options.map((o) => o.value)).toEqual(Object.keys(ventajas.VENTAJAS));
});

test("elegir una ventaja abre su formulario con los escalones actuales", async () => {
    const i = interaccion({ customId: "paneladmin_levels_ventaja_sel", values: ["conectar"] });
    expect(await selectTexto(i)).toBe(true);
    const form = ultimo(i.showModal).toJSON();
    expect(form.custom_id).toBe("paneladmin_levels_ventaja_modal_conectar");
    expect(form.components[0].components[0].value).toBe("12:240");
});

test("guardar escalones nuevos cambia el valor y la siguiente ventaja en el perfil, y se audita", async () => {
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, "u20", 20);
    const i = interaccion({
        customId: "paneladmin_levels_ventaja_modal_conectar",
        fields: { getTextInputValue: () => "10:180, 20:300" },
    });
    expect(await modal(i)).toBe(true);
    expect(ventajas.escalonesDe(G, "conectar")).toEqual([
        [10, 180],
        [20, 300],
    ]);
    expect(ventajas.valor(G, "u20", "conectar", 120)).toBe(300);
    expect(ventajas.nivelMinimo(G, "conectar")).toBe(10);
    expect(ultimo(i.reply).content).toContain("20:300 (5 horas)");
    expect(auditoria().at(-1)).toMatchObject({ action: "xp.ventaja.set" });
    expect(JSON.parse(auditoria().at(-1).details)).toEqual({
        ventaja: "conectar",
        escalones: [
            [10, 180],
            [20, 300],
        ],
    });
});

test("unos escalones inválidos se rechazan sin cambiar los guardados", async () => {
    const antes = ventajas.escalonesDe(G, "conectar");
    const i = interaccion({
        customId: "paneladmin_levels_ventaja_modal_conectar",
        fields: { getTextInputValue: () => "20:300, 10:180" },
    });
    expect(await modal(i)).toBe(true);
    expect(ultimo(i.reply).content).toMatch(/Escalones inválidos/);
    expect(ventajas.escalonesDe(G, "conectar")).toEqual(antes);
});

test("dejar el campo vacío restablece los escalones por defecto y lo audita", async () => {
    const i = interaccion({
        customId: "paneladmin_levels_ventaja_modal_conectar",
        fields: { getTextInputValue: () => "   " },
    });
    expect(await modal(i)).toBe(true);
    expect(ventajas.escalonesDe(G, "conectar")).toEqual(ventajas.VENTAJAS.conectar.escalones);
    expect(ultimo(i.reply).content).toContain("por defecto");
    expect(auditoria().at(-1).action).toBe("xp.ventaja.reset");
});

test("la descripción del panel no supera el límite de Discord aunque haya escalones largos", async () => {
    const G2 = "g-panel-ventajas-largo";
    const largos = Array.from({ length: 20 }, (_, i) => [i + 1, 123456789012345]);
    for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(G2, clave, largos);
    const i = interaccion({ customId: "paneladmin_levels_ventajas", guildId: G2 });
    expect(await boton(i)).toBe(true);
    expect(ultimo(i.update).embeds[0].data.description.length).toBeLessThanOrEqual(4096);
});

test("un selector o formulario que no es suyo no lo atiende", async () => {
    expect(await boton(interaccion({ customId: "paneladmin_otro" }))).toBe(false);
    expect(await selectTexto(interaccion({ customId: "paneladmin_levels_reward_search_pick_5" }))).toBe(false);
    expect(await modal(interaccion({ customId: "paneladmin_levels_ventaja_editar" }))).toBe(false);
    expect(await modal(interaccion({ customId: "paneladmin_otro_modal" }))).toBe(false);
});
