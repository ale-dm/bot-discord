// Piezas comunes del panel admin (src/adminPanel/common.js): la auditoría guarda el mismo objeto que antes y no rompe
// si la interacción no trae usuario.
const adminAudit = require("../src/systems/adminAudit");
const { auditar, filaNavegacion } = require("../src/adminPanel/common");

afterEach(() => jest.restoreAllMocks());

describe("auditar", () => {
    test("guarda servidor, actor, acción y detalles tal cual", () => {
        const spy = jest.spyOn(adminAudit, "logAdminAction").mockReturnValue(true);
        const i = { guildId: "g-1", user: { id: "admin-1" } };

        auditar(i, "calendario.crear", { id: 3, inicio: 1000 });

        expect(spy).toHaveBeenCalledWith({
            guildId: "g-1",
            actorId: "admin-1",
            action: "calendario.crear",
            details: { id: 3, inicio: 1000 },
        });
    });

    test("sin detalles guarda null y sin usuario no lanza", () => {
        const spy = jest.spyOn(adminAudit, "logAdminAction").mockReturnValue(false);

        expect(() => auditar({ guildId: "g-2" }, "pase.activo", null)).not.toThrow();
        expect(spy).toHaveBeenCalledWith({
            guildId: "g-2",
            actorId: undefined,
            action: "pase.activo",
            details: null,
        });
    });
});

describe("filaNavegacion", () => {
    test("lleva los botones de Comunidad y Config Global con sus customIds de siempre", () => {
        const fila = filaNavegacion().toJSON();
        expect(fila.components.map((b) => [b.custom_id, b.label, b.style])).toEqual([
            ["paneladmin_com_home", "📣 Comunidad", 2],
            ["paneladmin_cfg_home", "⚙️ Config Global", 2],
        ]);
    });
});
