// Ventajas de nivel que tocan economía y esperas (#792, #793, #794, #809, #810): banco, tienda, casino,
// /trabajar y seguro antirrobo. BD en memoria real.
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.TRABAJAR_COOLDOWN_SEC = "1800";
process.env.TRABAJAR_BASE_MIN = "20";
process.env.TRABAJAR_BASE_MAX = "50";
process.env.TRABAJAR_BONUS_NIVEL = "2";
process.env.TRABAJAR_PROB_FALLO = "0.12";

jest.mock("../src/services/geminiClient", () => ({
    ...jest.requireActual("../src/services/geminiClient"),
    generateContentWithTimeout: jest.fn(async () => ({ text: "Turno hecho.", candidates: [{ finishReason: "STOP" }] })),
}));

const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const depositos = require("../src/systems/depositos");
const patrimonio = require("../src/systems/patrimonio");
const tienda = require("../src/systems/tienda");
const tx = require("../src/systems/casinoTransactions");
const seguro = require("../src/systems/seguroAntirrobo");
const { trabajar } = require("../src/systems/duende/trabajo");

const AHORA = Date.UTC(2026, 0, 1);
let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
const conNivel = (guildId, userId, nivel) =>
    db
        .prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, xp, nivel, xp_total, ultimo_msg) VALUES (?, ?, 0, ?, 0, ?)")
        .run(guildId, userId, nivel, AHORA);
const conEfectivo = (userId, cantidad) => {
    db.prepare("INSERT OR IGNORE INTO banco (userId, saldo, enMano) VALUES (?, 0, 0)").run(userId);
    const actual = dinero.efectivo(userId);
    if (actual > 0) dinero.cobrar(userId, actual);
    dinero.pagar(userId, cantidad);
};
const conBanco = (userId, cantidad) => {
    db.prepare("INSERT OR IGNORE INTO banco (userId, saldo, enMano) VALUES (?, 0, 0)").run(userId);
    const actual = dinero.banco(userId);
    if (actual > 0) dinero.cobrarBanco(userId, actual);
    dinero.pagarBanco(userId, cantidad);
};

afterEach(() => jest.restoreAllMocks());

test("#792: el interés del banco sube en los niveles 12, 20 y 30", () => {
    const G = nuevo("g-ventaja-banco");
    const base = nuevo("u-banco");
    const alto = nuevo("u-banco");
    conNivel(G, base, 0);
    conNivel(G, alto, 20);
    conBanco(base, 10000);
    conBanco(alto, 10000);
    expect(depositos.crear(base, G, 10000, 7, AHORA).deposito.interes).toBe(100);
    expect(depositos.crear(alto, G, 10000, 7, AHORA).deposito.interes).toBe(120);

    conBanco(base, 100000);
    conBanco(alto, 100000);
    const cfg = patrimonio.configuracion();
    expect(patrimonio.calcularCiclo(base, cfg).interes).toBe(500);
    expect(patrimonio.calcularCiclo(alto, cfg).interes).toBe(600);
});

test("#793: la tienda aplica 5 % de descuento en el nivel 12 y 10 % en el 25", () => {
    const G = nuevo("g-ventaja-tienda");
    db.prepare("INSERT INTO objeto (id, nombre, descripcion, tipo, unico) VALUES (?, 'Objeto ventaja', 'x', 'arma', 0)").run(9001);
    db.prepare("INSERT INTO tienda (id, objetoId, precio, stock) VALUES (?, 9001, 200, NULL)").run(9001);
    const item = tienda.itemTienda(9001);
    const n12 = nuevo("u-tienda");
    const n25 = nuevo("u-tienda");
    const bajo = nuevo("u-tienda");
    conNivel(G, n12, 12);
    conNivel(G, n25, 25);
    conNivel(G, bajo, 0);
    expect(tienda.conDescuentoVentaja(G, n12, item).precio).toBe(190);
    expect(tienda.conDescuentoVentaja(G, n25, item).precio).toBe(180);
    expect(tienda.conDescuentoVentaja(G, bajo, item).precio).toBe(200);
    conEfectivo(n25, 1000);
    expect(tienda.cobrarCompra(n25, G, item)).toBe(true);
    expect(dinero.efectivo(n25)).toBe(820);
    expect(tienda.comprobarCompra(G, nuevo("u-tienda-pobre"), item, { buy_cooldown_sec: 0, daily_limit: 0 }).ok).toBe(true);
});

test("#794: el tope de apuesta del casino sube en los niveles 16 y 30", () => {
    const G = nuevo("g-ventaja-casino");
    guildSettings.setManySettings(G, { "casino.min_bet": 10, "casino.max_bet": 1000 });
    const n16 = nuevo("u-casino");
    const n30 = nuevo("u-casino");
    const bajo = nuevo("u-casino");
    conNivel(G, n16, 16);
    conNivel(G, n30, 30);
    conNivel(G, bajo, 0);
    expect(tx.validarApuesta(1200, 100000, G, "ruleta", n16).valida).toBe(true);
    expect(tx.validarApuesta(1200, 100000, G, "ruleta", bajo).valida).toBe(false);
    expect(tx.validarApuesta(1500, 100000, G, "ruleta", n30).valida).toBe(true);
    expect(tx.validarApuesta(1501, 100000, G, "ruleta", n30).valida).toBe(false);
    conEfectivo(n16, 5000);
    expect(tx.descontarApuesta(n16, 1200, G, "ruleta").exito).toBe(true);
});

test("#809: /trabajar espera menos en los niveles 8 y 20", async () => {
    const G = nuevo("g-ventaja-trabajar");
    const u = nuevo("u-trabajar");
    conNivel(G, u, 20);
    const reloj = jest.spyOn(Date, "now").mockReturnValue(AHORA);
    const r = await trabajar(G, { id: u, username: u }, "canal");
    expect(r.ok).toBe(true);
    reloj.mockReturnValue(AHORA + 1079 * 1000);
    const antes = await trabajar(G, { id: u, username: u }, "canal");
    expect(antes).toMatchObject({ ok: false, reason: "cooldown" });
    reloj.mockReturnValue(AHORA + 1080 * 1000);
    expect((await trabajar(G, { id: u, username: u }, "canal")).ok).toBe(true);
});

test("#810: el seguro antirrobo cuesta un 25 % menos desde el nivel 16", () => {
    const G = nuevo("g-ventaja-seguro");
    guildSettings.setManySettings(G, { "economia.seguro_precio": 2000, "economia.seguro_cooldown_h": 0 });
    const u = nuevo("u-seguro");
    const bajo = nuevo("u-seguro");
    conNivel(G, u, 16);
    conNivel(G, bajo, 0);
    conEfectivo(u, 5000);
    const r = seguro.comprar(u, G, AHORA);
    expect(r).toMatchObject({ ok: true, precio: 1500 });
    expect(dinero.efectivo(u)).toBe(3500);
    expect(db.prepare("SELECT cantidad FROM historial WHERE userId = ? ORDER BY id DESC").get(u).cantidad).toBe(-1500);

    conEfectivo(bajo, 5000);
    expect(seguro.comprar(bajo, G, AHORA).precio).toBe(2000);
});
