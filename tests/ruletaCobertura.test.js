// Ruleta del casino (juegos/casino/ruleta) de principio a fin: el tipo de apuesta, qué paga cada una, el RTP, el
// botón Repetir y la animación. La ruleta no tiene inyección de azar: Math.random solo se llama para tirar el número
// (número n → (n + 0.5) / 37). Los relojes son simulados para que el giro sea instantáneo en los tests.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const cas = require("../src/systems/casinoTransactions");
// Los espías van antes de cargar ruleta: el módulo desestructura estas funciones al cargarse. Sin mockear devuelven
// lo real.
jest.spyOn(cas, "procesarGanancia");
jest.spyOn(cas, "procesarPerdida");
const ruleta = require("../src/juegos/casino/ruleta");
const { FLAG_V2 } = require("../src/paneles/v2");
const { panel, titulo: tituloV2, texto, filas, selects, children, ids: idsV2 } = require("./helpers/v2");

const GUILD_RTP = "g-ruleta-rtp";
guildSettings.setSetting(GUILD_RTP, "casino.rtp_ruleta", 50);

let n = 0;
let azar = null;
/** Un jugador con exactamente `efectivo` en mano (las cuentas nuevas arrancan con un saldo inicial). */
function jugador(efectivo = 1000) {
    const id = `ruleta-cob-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const saldo = (id) => dinero.efectivo(id);
const ultimaRuleta = (id) =>
    db.prepare("SELECT resultado, detalle FROM casino WHERE userId = ? AND juego = 'ruleta' ORDER BY rowid DESC LIMIT 1").get(id);

/** La próxima tirada: sale `numero`. */
function salidaEn(numero) {
    if (azar) azar.mockRestore();
    azar = jest.spyOn(Math, "random").mockReturnValue((numero + 0.5) / 37);
}

/** Un /ruleta: la interacción del comando con su respuesta diferida y su edición. */
function comando(userId, { apuesta = 100, numero = null, tipo = null, guildId = null, editReply, deferReply } = {}) {
    return {
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId,
        options: {
            getInteger: (nombre) => (nombre === "apuesta" ? apuesta : nombre === "numero" ? numero : null),
            getString: (nombre) => (nombre === "tipo" ? tipo : null),
        },
        reply: jest.fn(async () => {}),
        deferReply: deferReply || jest.fn(async () => {}),
        editReply: editReply || jest.fn(async () => {}),
    };
}

/** Un botón de la ruleta. `dueno`: quien ejecutó el comando que creó el mensaje (sin él, nadie lo es). */
function boton(userId, customId, { dueno = userId, sinDueno = false, guildId = null } = {}) {
    return {
        customId,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId,
        message: sinDueno ? {} : { interaction: { user: { id: dueno } } },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
}

/** Ejecuta el comando con los relojes simulados (la animación tarda varios segundos reales). */
async function jugar(i) {
    const partida = ruleta.run(null, i);
    await jest.runAllTimersAsync();
    await partida;
    return i;
}
async function pulsar(i) {
    const partida = ruleta.handleButton(null, i);
    await jest.runAllTimersAsync();
    await partida;
    return i;
}
const titulo = (i) => tituloV2(i.editReply.mock.calls.at(-1)[0]);
const descripcion = (i) => texto(i.editReply.mock.calls.at(-1)[0]);
const GANA = "🏆  ¡¡ G A N A S T E !!  🏆";
const PIERDE = "💀  P E R D I S T E  💀";

beforeEach(() => {
    jest.useFakeTimers();
});
afterEach(() => {
    azar?.mockRestore();
    azar = null;
    jest.useRealTimers();
});

describe("qué paga cada apuesta", () => {
    test("sin tipo ni número, pide elegir una apuesta y no cobra", async () => {
        const u = jugador(1000);
        const i = await jugar(comando(u));
        expect(i.reply.mock.calls[0][0].content).toMatch(/Elige un \*\*tipo\*\*/);
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1000);
    });

    test("número exacto: acierta y cobra 35 veces la apuesta (de 900 a 4500)", async () => {
        const u = jugador(1000);
        salidaEn(17);
        const i = await jugar(comando(u, { numero: 17 }));
        expect(saldo(u)).toBe(4500);
        expect(ultimaRuleta(u)).toMatchObject({ resultado: 3500 });
        expect(titulo(i)).toBe(GANA);
    });

    test("número exacto 0: también es un número que se puede acertar", async () => {
        const u = jugador(1000);
        salidaEn(0);
        const i = await jugar(comando(u, { numero: 0 }));
        expect(titulo(i)).toBe(GANA);
        expect(saldo(u)).toBe(4500);
    });

    test("color: acertar el rojo cobra la apuesta doble (900 → 1100)", async () => {
        const u = jugador(1000);
        salidaEn(1); // 1 es rojo
        const i = await jugar(comando(u, { tipo: "color:rojo" }));
        expect(saldo(u)).toBe(1100);
        expect(titulo(i)).toBe(GANA);
    });

    test("color: el negro pierde si sale rojo", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const i = await jugar(comando(u, { tipo: "color:negro" }));
        expect(saldo(u)).toBe(900);
        expect(ultimaRuleta(u).resultado).toBe(-100);
        expect(titulo(i)).toBe(PIERDE);
    });

    test("paridad: par gana con un par y pierde con un impar", async () => {
        const par = jugador(1000);
        salidaEn(4);
        await jugar(comando(par, { tipo: "paridad:par" }));
        expect(saldo(par)).toBe(1100);

        const impar = jugador(1000);
        salidaEn(4);
        await jugar(comando(impar, { tipo: "paridad:impar" }));
        expect(saldo(impar)).toBe(900);
    });

    test("mitad: bajo cubre 1-18 y alto cubre 19-36", async () => {
        const bajo = jugador(1000);
        salidaEn(18);
        await jugar(comando(bajo, { tipo: "mitad:bajo" }));
        expect(saldo(bajo)).toBe(1100);

        const alto = jugador(1000);
        salidaEn(19);
        await jugar(comando(alto, { tipo: "mitad:alto" }));
        expect(saldo(alto)).toBe(1100);

        const aciertaNo = jugador(1000);
        salidaEn(18);
        await jugar(comando(aciertaNo, { tipo: "mitad:alto" }));
        expect(saldo(aciertaNo)).toBe(900);
    });

    test("docena: la 2ª (13-24) paga 2 veces la apuesta de ganancia; la 3ª no", async () => {
        const acierta = jugador(1000);
        salidaEn(13);
        await jugar(comando(acierta, { tipo: "docena:2" }));
        expect(saldo(acierta)).toBe(1200);
        expect(ultimaRuleta(acierta).resultado).toBe(200);

        const falla = jugador(1000);
        salidaEn(13);
        await jugar(comando(falla, { tipo: "docena:3" }));
        expect(saldo(falla)).toBe(900);
    });

    test.each(["color:rojo", "paridad:par", "mitad:bajo", "docena:1"])(
        "el 0 no gana %s: la banca gana y el resultado lo dice",
        async (tipo) => {
            const u = jugador(1000);
            salidaEn(0);
            const i = await jugar(comando(u, { tipo }));
            expect(saldo(u)).toBe(900);
            expect(titulo(i)).toBe(PIERDE);
            expect(descripcion(i)).toMatch(/verde \(banca gana\)/);
        },
    );

    test("un tipo que no existe se cobra como pérdida", async () => {
        const u = jugador(1000);
        salidaEn(5);
        await jugar(comando(u, { tipo: "foo:bar" }));
        expect(saldo(u)).toBe(900);
    });
});

describe("apuestas no válidas", () => {
    test("sin saldo para la apuesta, avisa en privado y no gira", async () => {
        const u = jugador(50);
        const i = await jugar(comando(u, { tipo: "color:rojo" }));
        expect(i.reply.mock.calls[0][0].content).toMatch(/Saldo insuficiente/);
        expect(i.reply.mock.calls[0][0].flags).toBeDefined();
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(50);
    });

    test("por debajo del mínimo (10) la rechaza la validación de apuestas, sin girar", async () => {
        const u = jugador(1000);
        const i = await jugar(comando(u, { apuesta: 5, tipo: "color:rojo" }));
        expect(i.reply.mock.calls[0][0].content).toMatch(/La apuesta mínima es de 10 monedas/);
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1000);
    });

    test("por encima del máximo (100.000) también la rechaza", async () => {
        const u = jugador(200000);
        const i = await jugar(comando(u, { apuesta: 100001, tipo: "color:rojo" }));
        expect(i.reply.mock.calls[0][0].content).toMatch(/La apuesta máxima es de 100\D?000 monedas/);
        expect(saldo(u)).toBe(200000);
    });

    test("apostar justo el mínimo sí gira", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const i = await jugar(comando(u, { apuesta: 10, tipo: "color:rojo" }));
        expect(i.deferReply).toHaveBeenCalled();
        expect(saldo(u)).toBe(1010);
    });
});

describe("RTP de la ruleta", () => {
    test("con rtp al 50 %, la ganancia neta se reduce a la mitad", async () => {
        const u = jugador(1000);
        salidaEn(1);
        await jugar(comando(u, { tipo: "color:rojo", guildId: GUILD_RTP }));
        expect(ultimaRuleta(u).resultado).toBe(50);
    });
});

describe("calle (#459)", () => {
    const sistema = require("../src/systems/casino/ruleta");

    test("solo es calle la primera casilla de una fila del tapete: 1, 4, 7… 34", () => {
        expect(sistema.CALLES).toEqual([1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34]);
        for (const v of ["1", 4, "34"]) expect(sistema.esCalleValida(v)).toBe(true);
        for (const v of ["0", "2", "35", "37", "-2", "", "x", null]) expect(sistema.esCalleValida(v)).toBe(false);
        expect(sistema.numerosDeCalle("7")).toEqual([7, 8, 9]);
        expect(sistema.numerosDeCalle("8")).toEqual([]);
    });

    test("una calle ganadora paga 11 a 1 y una perdedora descuenta la apuesta", () => {
        for (const salido of [7, 8, 9]) expect(sistema.calcularPago("calle", "7", salido, 100)).toBe(1100);
        for (const salido of [0, 6, 10, 36]) expect(sistema.calcularPago("calle", "7", salido, 100)).toBe(-100);
        expect(sistema.calcularPago("calle", "8", 8, 100)).toBe(-100); // un valor que no es calle nunca gana
    });

    test("jugada completa: acierta una calle (de 900 a 2100) y falla otra", async () => {
        const u = jugador(1000);
        salidaEn(8);
        const i = await jugar(comando(u, { tipo: "calle:7" }));
        expect(titulo(i)).toBe(GANA);
        expect(saldo(u)).toBe(2100);
        expect(descripcion(i)).toContain("calle **7-8-9** (×12)");

        salidaEn(20);
        const j = await jugar(comando(u, { tipo: "calle:7" }));
        expect(titulo(j)).toBe(PIERDE);
        expect(saldo(u)).toBe(2000);
    });

    test("un valor que no forma calle se rechaza sin cobrar", async () => {
        const u = jugador(1000);
        const i = await jugar(comando(u, { tipo: "calle:5" }));
        expect(i.reply.mock.calls[0][0].content).toMatch(/Esa calle no existe/);
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1000);
    });

    test("Repetir vuelve a funcionar con una calle, y su identificador cabe en un botón", async () => {
        const u = jugador(1000);
        salidaEn(31);
        const i = await jugar(comando(u, { tipo: "calle:31" }));
        const repetir = filas(i.editReply.mock.calls.at(-1)[0])[0].components[0].custom_id;
        expect(repetir).toBe("casino_play_ruleta_100_calle_31");
        expect(repetir.length).toBeLessThanOrEqual(100);

        salidaEn(33);
        const r = await pulsar(boton(u, "ruleta_rept_100_calle_31"));
        expect(titulo(r)).toBe(GANA);
        expect(saldo(u)).toBe(3200); // 2100 tras la primera calle ganadora y otros 1.100 netos de la repetición
    });

    test("el panel ofrece la calle: tipo, desplegable de 12 filas y importe con su identificador", () => {
        const casino = require("../src/paneles/casino");
        const tipos = idsV2(casino.buildPickRuleta("x"));
        expect(tipos).toContain("casino_pick_ruleta_calle");

        const sel = selects(casino.buildPickCalle("x"))[0];
        expect(sel.custom_id).toBe("casino_ruleta_calle_sel");
        expect(sel.options.map((o) => o.label)).toEqual(sistema.CALLES.map((c) => `${c}-${c + 1}-${c + 2}`));

        const monto = casino.buildPickMontoRuleta("x", "calle", "7");
        expect(texto(monto)).toContain("7-8-9");
        const ids = idsV2(monto);
        expect(ids).toContain("casino_play_ruleta_100_calle_7");
    });

    test("el desplegable de calles lleva al importe de esa calle", async () => {
        const juegos = require("../src/commands/juegos/juegos");
        const i = { customId: "casino_ruleta_calle_sel", values: ["10"], user: { id: "x" }, update: jest.fn(async () => {}) };
        await juegos.handleSelect(null, i);
        expect(texto(i.update.mock.calls[0][0])).toContain("10-11-12");
        const n = { customId: "casino_ruleta_numero_sel", values: ["17"], user: { id: "x" }, update: jest.fn(async () => {}) };
        await juegos.handleSelect(null, n);
        expect(texto(n.update.mock.calls[0][0])).toContain("Número: **17**");
    });
});

describe("animación", () => {
    test("el giro enseña el GIF del número salido sin resultado ni saldo, y después el resultado dibujado", async () => {
        const u = jugador(1000);
        salidaEn(17);
        const i = await jugar(comando(u, { tipo: "color:negro" }));
        expect(i.editReply).toHaveBeenCalledTimes(2);
        const giro = i.editReply.mock.calls[0][0];
        expect(giro.flags & FLAG_V2).toBe(FLAG_V2);
        expect(giro.attachments).toEqual([]);
        expect(giro.files[0].name).toBe("ruleta.gif");
        expect(giro.files[0].attachment.slice(0, 6).toString()).toBe("GIF89a");
        expect(children(giro).find((c) => c.type === 12).items[0].media.url).toBe("attachment://ruleta.gif");
        expect(panel(giro).cont.accent_color).toBe(0x5865f2);
        expect(filas(giro)).toEqual([]);
        expect(texto(giro)).not.toMatch(/17|G A N A S T E|P E R D I S T E|Antes|Ahora|Neto|Saldo/);
        expect(tituloV2(giro)).toBe("🎡 Ruleta — Girando...");

        const resultado = i.editReply.mock.calls[1][0];
        expect(resultado.files[0].name).toBe("ruleta.png");
        expect(resultado.files[0].attachment[0]).toBe(0x89);
        expect(children(resultado).find((c) => c.type === 12).items[0].media.url).toBe("attachment://ruleta.png");
        expect(tituloV2(resultado)).toBe(GANA);
        expect(texto(resultado)).toContain("⚫ **17**");
        expect(texto(resultado)).toMatch(/Antes/);
        expect(texto(resultado)).toMatch(/Ahora/);
        expect(texto(resultado)).toMatch(/Neto/);
        expect(saldo(u)).toBe(1100);
    });

    test("el resultado final conserva el botón Repetir con la misma apuesta y tipo", async () => {
        const u = jugador(1000);
        salidaEn(2);
        const i = await jugar(comando(u, { tipo: "color:negro" }));
        const fila = filas(i.editReply.mock.calls.at(-1)[0])[0];
        expect(fila.components[0].custom_id).toBe("casino_play_ruleta_100_color_negro");
    });

    test("si Discord no deja editar el mensaje, la partida se liquida igual", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const editReply = jest.fn().mockRejectedValue(new Error("Unknown Message"));
        await jugar(comando(u, { tipo: "color:rojo", editReply }));
        expect(saldo(u)).toBe(1100);
        expect(ultimaRuleta(u).resultado).toBe(100);
    });

    test("si no se puede diferir la respuesta, sigue girando y paga", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const deferReply = jest.fn().mockRejectedValue(new Error("Interaction expired"));
        await jugar(comando(u, { tipo: "color:rojo", deferReply }));
        expect(saldo(u)).toBe(1100);
    });
});

describe("botón Repetir", () => {
    test("quien jugó puede repetir: vuelve a girar con la misma apuesta y tipo", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const i = await pulsar(boton(u, "ruleta_rept_100_color_rojo"));
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(saldo(u)).toBe(1100);
        expect(titulo(i)).toBe(GANA);
    });

    test("repetir un número exacto (con el número dentro del identificador)", async () => {
        const u = jugador(1000);
        salidaEn(17);
        await pulsar(boton(u, "ruleta_rept_100_numero_17"));
        expect(saldo(u)).toBe(4500);
    });

    test("otra persona no puede usar el botón", async () => {
        const u = jugador(1000);
        const i = await pulsar(boton(u, "ruleta_rept_100_color_rojo", { dueno: "otro-usuario" }));
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1000);
    });

    test("si el mensaje no guarda quién lo creó, cualquiera puede pulsar", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const i = await pulsar(boton(u, "ruleta_rept_100_color_rojo", { sinDueno: true }));
        expect(i.deferUpdate).toHaveBeenCalled();
    });

    test("repetir sin saldo para la apuesta avisa y no gira", async () => {
        const u = jugador(50);
        const i = await pulsar(boton(u, "ruleta_rept_100_color_rojo"));
        expect(i.reply.mock.calls[0][0].content).toMatch(/No tienes \*\*100\*\* 🪙 para repetir/);
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(50);
    });

    test("un botón de la ruleta que no es Repetir no hace nada", async () => {
        const u = jugador(1000);
        const i = await pulsar(boton(u, "ruleta_otra_cosa"));
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1000);
    });
});

describe("si el pago no se registra", () => {
    test("una ganancia que no se puede cobrar avisa del error y no anuncia un resultado", async () => {
        const u = jugador(1000);
        salidaEn(1);
        cas.procesarGanancia.mockReturnValueOnce(false);
        const i = await jugar(comando(u, { tipo: "color:rojo" }));
        const ultimo = i.editReply.mock.calls.at(-1)[0];
        expect(ultimo.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(ultimo)).toMatch(/No se pudo registrar el resultado/);
        expect(ultimo.content).toBeNull();
        expect(ultimo.embeds).toEqual([]);
        expect(ultimo.attachments).toEqual([]);
    });

    test("una pérdida que no se puede cobrar avisa del error y no anuncia un resultado", async () => {
        const u = jugador(1000);
        salidaEn(2); // el 2 es negro: pierde quien apostó al rojo
        cas.procesarPerdida.mockReturnValueOnce(false);
        const i = await jugar(comando(u, { tipo: "color:rojo" }));
        const ultimo = i.editReply.mock.calls.at(-1)[0];
        expect(ultimo.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(ultimo)).toMatch(/No se pudo registrar el resultado/);
        expect(ultimo.content).toBeNull();
        expect(ultimo.embeds).toEqual([]);
        expect(ultimo.attachments).toEqual([]);
    });
});
