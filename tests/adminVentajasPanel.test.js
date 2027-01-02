// Panel admin → Niveles → 🎁 Ventajas (#789, #1352): ver los escalones por filas en Components V2, cambiarlos por
// ventaja, validar y volver a los de por defecto. Usa la BD en memoria real (ventajas + admin_audit).
const db = require("../src/core/db");
const ventajas = require("../src/systems/ventajas");
const { boton, modal, selectTexto } = require("../src/adminPanel/niveles/ventajas");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const G = "g-panel-ventajas";

function interaccion(extra = {}) {
    return {
        customId: "",
        guildId: G,
        guild: { id: G, name: "Bosque Encantado" },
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
const botonDe = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const paginaSiguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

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
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) expect(sel.options.length).toBeLessThanOrEqual(25);
}

test("la pantalla lista todas las ventajas en filas con sus escalones y su botón, y abre el selector", async () => {
    const i = interaccion({ customId: "paneladmin_levels_ventajas" });
    expect(await boton(i)).toBe(true);
    const payload = ultimo(i.update);
    comprobarV2(payload);
    const t = texto(payload);
    expect(t).toContain("## 🎁 Ventajas por nivel");
    expect(t).toContain("### 🎁 Duración en voz");
    expect(t).toContain("12:240 (4 horas)");
    expect(botonDe(payload, "paneladmin_levels_ventaja_edit_conectar").label).toBe("✏️ Editar");
    const menu = selects(payload)[0];
    expect(menu.custom_id).toBe("paneladmin_levels_ventaja_sel");
    expect(menu.options.map((o) => o.value)).toEqual(Object.keys(ventajas.VENTAJAS));
    expect(ids(payload)).toEqual(expect.arrayContaining(["paneladmin_levels_home", "paneladmin_home"]));
});

test("elegir una ventaja abre su formulario con los escalones actuales", async () => {
    const i = interaccion({ customId: "paneladmin_levels_ventaja_sel", values: ["conectar"] });
    expect(await selectTexto(i)).toBe(true);
    const form = ultimo(i.showModal).toJSON();
    expect(form.custom_id).toBe("paneladmin_levels_ventaja_modal_conectar");
    expect(form.components[0].components[0].value).toBe("12:240");
});

test("el botón de una fila abre su formulario con los escalones actuales", async () => {
    const i = interaccion({ customId: "paneladmin_levels_ventaja_edit_conectar" });
    expect(await boton(i)).toBe(true);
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
    const payload = ultimo(i.reply);
    comprobarV2(payload);
    expect(texto(payload)).toContain("20:300 (5 horas)");
    expect(texto(payload)).toContain("Duración en voz");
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
    const payload = ultimo(i.reply);
    comprobarV2(payload);
    expect(texto(payload)).toMatch(/Escalones inválidos/);
    expect(ventajas.escalonesDe(G, "conectar")).toEqual(antes);
});

test("dejar el campo vacío restablece los escalones por defecto y lo audita", async () => {
    const i = interaccion({
        customId: "paneladmin_levels_ventaja_modal_conectar",
        fields: { getTextInputValue: () => "   " },
    });
    expect(await modal(i)).toBe(true);
    expect(ventajas.escalonesDe(G, "conectar")).toEqual(ventajas.VENTAJAS.conectar.escalones);
    const payload = ultimo(i.reply);
    comprobarV2(payload);
    expect(texto(payload)).toContain("por defecto");
    expect(auditoria().at(-1).action).toBe("xp.ventaja.reset");
});

test("con escalones largos se pagina sin pasar de 40 componentes ni 4.000 caracteres ni recortar", async () => {
    const G2 = "g-panel-ventajas-largo";
    const largos = Array.from({ length: 20 }, (_, i) => [i + 1, 123456789]);
    for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(G2, clave, largos);
    const vistas = [];
    let id = "paneladmin_levels_ventajas";
    for (let p = 0; p < 30 && id; p++) {
        const i = interaccion({ customId: id, guildId: G2 });
        expect(await boton(i)).toBe(true);
        const payload = ultimo(i.update);
        comprobarV2(payload);
        vistas.push(payload);
        id = paginaSiguiente(payload);
    }
    expect(vistas.length).toBeGreaterThan(1);
    const todo = vistas.map(texto).join("\n");
    for (const ventaja of Object.values(ventajas.VENTAJAS)) expect(todo).toContain(ventaja.nombre);
    const menu = selects(vistas[0])[0];
    expect(menu.options.map((o) => o.value)).toEqual(Object.keys(ventajas.VENTAJAS));
    for (const opcion of menu.options) expect(opcion.label.length).toBeLessThanOrEqual(100);
});

test("con más de 40 ventajas las filas se paginan y el desplegable no supera 25 opciones", async () => {
    const G3 = "g-panel-ventajas-muchas";
    const originales = Object.keys(ventajas.VENTAJAS);
    const extras = [];
    try {
        for (let i = 0; i < 45; i++) {
            const clave = `extra_${String(i).padStart(2, "0")}`;
            extras.push(clave);
            ventajas.VENTAJAS[clave] = { nombre: `Ventaja extra ${String(i).padStart(2, "0")}`, escalones: [[10, 5]] };
        }
        const vistas = [];
        let id = "paneladmin_levels_ventajas";
        for (let p = 0; p < 30 && id; p++) {
            const i = interaccion({ customId: id, guildId: G3 });
            expect(await boton(i)).toBe(true);
            const payload = ultimo(i.update);
            comprobarV2(payload);
            vistas.push(payload);
            id = paginaSiguiente(payload);
        }
        expect(vistas.length).toBeGreaterThan(1);
        const todo = vistas.map(texto).join("\n");
        for (const clave of [...originales, ...extras]) expect(todo).toContain(ventajas.VENTAJAS[clave].nombre);
    } finally {
        for (const clave of extras) delete ventajas.VENTAJAS[clave];
    }
});

test("el formulario abierto desde una página que no es la primera vuelve a esa página con su aviso", async () => {
    const G4 = "g-panel-ventajas-pagina";
    const largos = Array.from({ length: 20 }, (_, i) => [i * 10 + 1, 123456789]);
    for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(G4, clave, largos);
    const primera = interaccion({ customId: "paneladmin_levels_ventajas", guildId: G4 });
    await boton(primera);
    const idSiguiente = paginaSiguiente(ultimo(primera.update));
    expect(idSiguiente).toBeTruthy();
    const segunda = interaccion({ customId: idSiguiente, guildId: G4 });
    await boton(segunda);
    const payloadPagina = ultimo(segunda.update);
    const clave = ids(payloadPagina)
        .find((id) => id.startsWith("paneladmin_levels_ventaja_edit_"))
        .slice("paneladmin_levels_ventaja_edit_".length);

    const nuevoTexto = largos.map(([nivel]) => `${nivel}:987654321`).join(", ");
    const i = interaccion({
        customId: `paneladmin_levels_ventaja_modal_${clave}`,
        guildId: G4,
        fields: { getTextInputValue: () => nuevoTexto },
    });
    expect(await modal(i)).toBe(true);
    const payload = ultimo(i.reply);
    comprobarV2(payload);
    const t = texto(payload);
    expect(t).toContain("987654321");
    expect(ids(payload)).toContain(`paneladmin_levels_ventaja_edit_${clave}`);
    expect(t).not.toContain(ventajas.VENTAJAS[Object.keys(ventajas.VENTAJAS)[0]].nombre);
});

test("un selector o formulario que no es suyo no lo atiende", async () => {
    expect(await boton(interaccion({ customId: "paneladmin_otro" }))).toBe(false);
    expect(await selectTexto(interaccion({ customId: "paneladmin_levels_reward_search_pick_5" }))).toBe(false);
    expect(await modal(interaccion({ customId: "paneladmin_levels_ventaja_editar" }))).toBe(false);
    expect(await modal(interaccion({ customId: "paneladmin_otro_modal" }))).toBe(false);
});
