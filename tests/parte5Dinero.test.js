// Parte 5 del plan de paneles: 💵 efectivo (lo que se gasta) y 🏦 banco (el sitio seguro).
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const tx = require("../src/systems/casinoTransactions");
guildSettings.setSetting("g-p5", "logros.enabled", false);
guildSettings.setSetting("g-p5", "pase.activo", false);
const banco = require("../src/perfil/dinero"); // botones dinero_* (antes el comando /banco)
const perfil = require("../src/commands/progresion/perfil");
const negocios = require("../src/systems/negocios");
const casino = require("../src/paneles/casino");
const economia = require("../src/paneles/economia");
const { titulo: tituloV2, filas: filasV2, ids: idsV2, texto: textoV2, campo: campoV2 } = require("./helpers/v2");

let n = 0;
function persona({ efectivo = 0, enBanco = 0 } = {}) {
    const id = `p5-${++n}`;
    db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, ?, ?)").run(id, enBanco, efectivo);
    return id;
}

describe("systems/dinero", () => {
    test("una cuenta nueva empieza con el dinero inicial en efectivo y el banco vacío", () => {
        expect(dinero.cuenta("nuevo-p5")).toEqual({ efectivo: dinero.INICIAL, banco: 0, negro: 0, total: dinero.INICIAL });
    });

    test("ingresar y sacar mueven entre efectivo y banco, sin pasarse de lo que hay", () => {
        const u = persona({ efectivo: 500 });
        expect(dinero.ingresar(u, 300)).toMatchObject({ ok: true, cuenta: { efectivo: 200, banco: 300 } });
        expect(dinero.ingresar(u, 300).ok).toBe(false);
        expect(dinero.sacar(u, 100)).toMatchObject({ ok: true, cuenta: { efectivo: 300, banco: 200 } });
        expect(dinero.sacar(u, 1000).ok).toBe(false);
        expect(dinero.sacar(u, -5).ok).toBe(false);
        const mov = dinero.movimientos(u, { tipo: "banco" });
        expect(mov.filas.map((m) => [m.descripcion, m.cantidad])).toEqual([
            ["Retirada del banco", 100],
            ["Ingreso en el banco", -300],
        ]);
    });

    test("cobrar no deja el efectivo en negativo y no toca el banco", () => {
        const u = persona({ efectivo: 50, enBanco: 10000 });
        expect(dinero.cobrar(u, 100)).toBe(false);
        expect(dinero.cobrar(u, 50)).toBe(true);
        expect(dinero.cuenta(u)).toMatchObject({ efectivo: 0, banco: 10000 });
    });

    test("transferir va de efectivo a efectivo, todo o nada", () => {
        const a = persona({ efectivo: 300, enBanco: 5000 });
        const b = persona();
        expect(dinero.transferir(a, b, 500).ok).toBe(false); // el banco no cuenta
        expect(dinero.transferir(a, a, 10).ok).toBe(false);
        expect(dinero.transferir(a, b, 200, { de: "A", a: "B" }).ok).toBe(true);
        expect(dinero.cuenta(a)).toMatchObject({ efectivo: 100, banco: 5000 });
        expect(dinero.cuenta(b).efectivo).toBe(200);
        expect(dinero.movimientos(b, { tipo: "transferencia" }).filas[0].descripcion).toBe("Transferencia recibida de A");
    });

    test("los más ricos cuentan efectivo y banco", () => {
        const rico = persona({ efectivo: 1, enBanco: 9_000_000 });
        expect(dinero.masRicos(1)[0]).toMatchObject({ userId: rico, total: 9_000_001 });
    });
});

test("el casino juega con el efectivo: con dinero solo en el banco no se puede apostar", () => {
    const u = persona({ enBanco: 5000 });
    expect(tx.descontarApuesta(u, 100, "g-p5").mensaje).toMatch(/No te llega el efectivo/);
    dinero.sacar(u, 100);
    expect(tx.descontarApuesta(u, 100, "g-p5").exito).toBe(true);
    expect(dinero.cuenta(u)).toMatchObject({ efectivo: 0, banco: 4900 });
});

describe("💰 Economía de /perfil (antes /banco)", () => {
    const interaccion = (userId, extra = {}) => ({
        user: { id: userId, username: userId, tag: userId },
        guildId: "g-p5",
        guild: { id: "g-p5" },
        message: { interaction: { user: { id: userId } } },
        client: { users: { fetch: async (id) => ({ id, username: `nombre-${id}` }) } },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });
    const modal = (userId, customId, cantidad) =>
        interaccion(userId, { customId, fields: { getStringSelectValues: () => null, getTextInputValue: () => String(cantidad) } });
    const num = (texto) => Number(String(texto).replace(/[^\d]/g, ""));

    test("enseña efectivo, banco y total, e ingresar actualiza el panel", async () => {
        const u = persona({ efectivo: 1000, enBanco: 200 });
        // Sin imagen sale el texto con las cifras que pinta el donut; /perfil seccion:eco (antes /banco).
        const respaldo = await economia.buildEconomia({ viewerId: u, nombre: u, guildId: "g-p5", sinDibujo: true });
        expect([num(campoV2(respaldo, "💵 Efectivo")), num(campoV2(respaldo, "🏦 Banco")), num(campoV2(respaldo, "💰 Total"))]).toEqual([
            1000, 200, 1200,
        ]);
        const i = interaccion(u, { options: { getUser: () => null, getString: () => "eco" } });
        await perfil.run(null, i);
        expect(textoV2(i.reply.mock.calls[0][0])).toContain("Secciones");

        const ingreso = modal(u, "dinero_modal_ingresar", 600);
        await banco.handleModal(null, ingreso);
        expect(dinero.banco(u)).toBe(800);
        expect(textoV2(ingreso.update.mock.calls[0][0])).toContain("Secciones");
    });

    test("💵 Sacar del banco desde el casino vuelve a pintar el selector de importes", async () => {
        const u = persona({ efectivo: 0, enBanco: 1000 });
        const pick = casino.buildPickApuesta(u, "blackjack");
        const ids = idsV2(pick);
        expect(ids).toContain("dinero_sacar_casino_pick_blackjack");

        const boton = interaccion(u, { customId: "dinero_sacar_casino_pick_blackjack" });
        await banco.handleButton(null, boton);
        expect(boton.showModal.mock.calls[0][0].data.custom_id).toBe("dinero_modal_sacar_casino_pick_blackjack");

        const envio = modal(u, "dinero_modal_sacar_casino_pick_blackjack", 500);
        await banco.handleModal(null, envio);
        const repintado = envio.update.mock.calls[0][0];
        expect(tituloV2(repintado)).toMatch(/Elige tu apuesta/);
        // Con 500 de efectivo, los botones de 50, 100 y 500 ya se pueden pulsar.
        expect(filasV2(repintado)[0].components.map((b) => b.disabled)).toEqual([false, false, false, true, true]);
        expect(envio.followUp.mock.calls[0][0].content).toMatch(/Has sacado/);
    });

    test("transferir: se elige a quién y la cantidad", async () => {
        const u = persona({ efectivo: 400 });
        const destino = persona();
        const elegir = interaccion(u, { customId: "dinero_transferir_a", users: { first: () => ({ id: destino, bot: false }) } });
        await banco.handleSelect(null, elegir);
        expect(elegir.showModal.mock.calls[0][0].data.custom_id).toBe(`dinero_modal_transferir_${destino}`);

        await banco.handleModal(null, modal(u, `dinero_modal_transferir_${destino}`, 150));
        expect(dinero.efectivo(destino)).toBe(150);
        const mov = dinero.movimientos(u, { tipo: "transferencia" }).filas[0];
        expect(mov).toMatchObject({ descripcion: `Transferencia a nombre-${destino}`, cantidad: -150 });
    });

    test("el menú de negocios compra, mejora y vende de verdad en la BD", async () => {
        const u = persona({ enBanco: 100000 });
        const elegir = (accion) => interaccion(u, { customId: "dinero_negocio_elegir", values: [`${accion}_lavanderia`] });

        const comprar = elegir("comprar");
        await banco.handleSelect(null, comprar);
        expect(negocios.estado(u).negocios).toMatchObject([{ tipo: "lavanderia", nivel: 1, pagado: 15000 }]);
        expect(dinero.banco(u)).toBe(85000);
        expect(textoV2(comprar.update.mock.calls[0][0])).toMatch(/Has comprado/);

        const mejorar = elegir("mejorar");
        await banco.handleSelect(null, mejorar);
        expect(negocios.estado(u).negocios).toMatchObject([{ tipo: "lavanderia", nivel: 2, pagado: 30000 }]);
        expect(dinero.banco(u)).toBe(70000);
        expect(textoV2(mejorar.update.mock.calls[0][0])).toMatch(/nivel \*\*2\*\*/);

        const vender = elegir("vender");
        await banco.handleSelect(null, vender);
        expect(negocios.estado(u).negocios).toEqual([]);
        expect(dinero.banco(u)).toBe(85000);
        expect(textoV2(vender.update.mock.calls[0][0])).toMatch(/Has vendido/);
    });

    test("Movimientos se filtran por tipo, y solo quien abrió el panel usa sus botones", async () => {
        const u = persona({ efectivo: 1000 });
        dinero.ingresar(u, 100);
        tx.procesarPerdida(u, "ruleta", 50, "Ruleta: perdiste 50", {});
        const filtro = interaccion(u, { customId: `dinero_filtro_${u}`, values: ["casino"] });
        await banco.handleSelect(null, filtro);
        const texto = textoV2(filtro.update.mock.calls[0][0]);
        expect(texto).toMatch(/Ruleta: perdiste 50/);
        expect(texto).not.toMatch(/Ingreso/);

        const intruso = interaccion("otro", { customId: "dinero_ingresar", message: { interaction: { user: { id: u } } } });
        await banco.handleButton(null, intruso);
        expect(intruso.showModal).not.toHaveBeenCalled();
    });
});
