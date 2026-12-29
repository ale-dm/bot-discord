// #1226 y #1227: la tenencia de TTCL y los límites y comisiones del mercado salen de un solo sitio y se comportan
// igual que antes con ajustes raros (comisión negativa, mínimo 0 o vacío) y con los datos ya guardados.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const mercado = require("../src/systems/cripto/mercado");
const paneles = require("../src/paneles/cripto");
const panelOrdenes = require("../src/paneles/cripto/ordenes");

const G = "g-cripto-comunes";
let n = 0;
function cliente(efectivo = 1_000_000) {
    const id = `cripto-comun-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const texto = (p) => p.embeds[0].data.description;

beforeEach(() => {
    db.prepare("UPDATE cripto_pool SET monedas = 1000000, ttcl = 10000 WHERE id = 1").run();
    db.prepare("DELETE FROM cripto_carteras WHERE cripto = 'TTCL'").run();
    db.prepare("DELETE FROM cripto_historial WHERE cripto = 'TTCL'").run();
    db.prepare("DELETE FROM action_limits WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    guildSettings.setManySettings(G, {
        "logros.enabled": false,
        "pase.activo": false,
        "cripto.fee_buy_pct": 1,
        "cripto.fee_sell_pct": 1,
        "cripto.min_buy": 100,
        "cripto.max_buy": 500000,
        "cripto.min_sell": 100,
        "cripto.max_sell": 500000,
        "cripto.cooldown_buy_sec": 0,
        "cripto.cooldown_sell_sec": 0,
        "cripto.max_impacto_pct": 0,
    });
});

describe("tenencia de TTCL (#1226)", () => {
    test("sale de mercado y devuelve 0 si no hay TTCL en cartera", () => {
        const u = cliente();
        expect(mercado.tenenciaTtcl(u)).toBe(0);
        expect(mercado.tenenciaTtcl("sin-cartera")).toBe(0);
        db.prepare("INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', 12.5)").run(u);
        expect(mercado.tenenciaTtcl(u)).toBe(12.5);
        // La cartera guardada de antes del cambio se lee igual desde las pantallas.
        expect(texto(paneles.pantallaVender(u, G))).toContain("**Tienes:** 12.5000 TTCL");
    });
});

describe("límites y comisiones de cripto (#1227)", () => {
    test("con los ajustes normales, compra y venta leen los mismos valores", () => {
        expect(mercado.limitesCompra(G)).toEqual({ min: 100, max: 500000, fee: 1 });
        expect(mercado.limitesVenta(G)).toEqual({ min: 100, max: 500000, fee: 1 });
        const u = cliente();
        expect(texto(paneles.pantallaComprar(u, G))).toContain("de 100 monedas a 500.000 monedas · comisión 1 %");
    });

    test("una comisión negativa se queda en 0 en la vista y en la operación, como en el mercado", async () => {
        guildSettings.setManySettings(G, {
            "cripto.fee_buy_pct": -5,
            "cripto.fee_sell_pct": -3,
            "cripto.min_buy": 1,
            "cripto.max_buy": 10000,
            "cripto.min_sell": 1,
            "cripto.max_sell": 10000,
        });
        expect(mercado.limitesCompra(G).fee).toBe(0);
        expect(mercado.limitesVenta(G).fee).toBe(0);
        const u = cliente();
        expect(texto(paneles.pantallaComprar(u, G))).toContain("comisión 0 %");
        expect(texto(paneles.pantallaConfirmarCompra(u, G, 1000))).toContain("comisión 0");
        expect(texto(panelOrdenes.pantallaConfirmarRecurrente(u, G, 1000, 24))).toContain("comisión 0");

        const compra = await mercado.ejecutarCompra(G, u, "TTCL", 1000);
        expect(compra.ok).toBe(true);
        expect(compra.fee).toBe(0);
        expect(compra.costeTotal).toBe(1000);

        expect(texto(paneles.pantallaVender(u, G))).toContain("comisión 0 %");
        expect(texto(panelOrdenes.pantallaConfirmarVentaMonedas(u, G, 500))).toContain("comisión 0");
        const venta = await mercado.ejecutarVenta(G, u, "TTCL", 50);
        expect(venta.ok).toBe(true);
        expect(venta.fee).toBe(0);
    });

    test("mínimo 0 o vacío y máximo vacío quedan en 1, con los mismos mensajes", async () => {
        guildSettings.setManySettings(G, {
            "cripto.min_buy": 0,
            "cripto.max_buy": 0,
            "cripto.min_sell": "",
            "cripto.max_sell": "",
        });
        expect(mercado.limitesCompra(G)).toEqual({ min: 1, max: 1, fee: 1 });
        expect(mercado.limitesVenta(G)).toEqual({ min: 1, max: 1, fee: 1 });
        const u = cliente();
        expect(texto(paneles.pantallaComprar(u, G))).toContain("de 1 monedas a 1 monedas · comisión 1 %");
        expect(await mercado.ejecutarCompra(G, u, "TTCL", 2)).toEqual({
            ok: false,
            msg: "La compra debe estar entre 1 y 1 🪙.",
        });
        db.prepare("INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', 10)").run(u);
        expect(await mercado.ejecutarVenta(G, u, "TTCL", 100)).toEqual({
            ok: false,
            msg: "La venta debe estar entre 1 y 1 🪙.",
        });
    });
});
