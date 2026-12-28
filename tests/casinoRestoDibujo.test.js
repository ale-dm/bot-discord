// Adivinar, rasca, PPT y doble o nada dibujados (#1009): cada escena con su resultado, lo tapado sin filtrar,
// textos legibles en móvil, y si falla el dibujo, la subida o Discord se cobra y paga igual una sola vez.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const adivinar = require("../src/juegos/casino/adivinar");
const adivinarDibujo = require("../src/juegos/casino/adivinarDibujo");
const rascaJuego = require("../src/juegos/casino/rasca");
const rascaDibujo = require("../src/juegos/casino/rascaDibujo");
const pptJuego = require("../src/juegos/casino/ppt");
const pptDibujo = require("../src/juegos/casino/pptDibujo");
const pptSerieJuego = require("../src/juegos/casino/pptSerie");
const pptSerieSistema = require("../src/systems/casino/pptSerie");
const dobleJuego = require("../src/juegos/casino/dobleONada");
const dobleSistema = require("../src/systems/casino/dobleONada");
const dobleDibujo = require("../src/juegos/casino/dobleDibujo");
const juegos = require("../src/commands/juegos/juegos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, children } = require("./helpers/v2");

let n = 0;
const jugador = (efectivo = 1000) => {
    const id = `resto-dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const saldo = (id) => dinero.efectivo(id);
const filasCasino = (id, juego) => db.prepare("SELECT resultado FROM casino WHERE userId = ? AND juego = ?").all(id, juego);

function interaccion(userId, extra = {}) {
    const base = {
        customId: null,
        guildId: null,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        message: { interaction: { user: { id: userId } } },
        options: {
            getInteger: (nombre) => (nombre === "apuesta" || nombre === "cantidad" ? 100 : null),
            getString: (nombre) => (nombre === "jugada" ? "piedra" : null),
            getBoolean: () => null,
            getUser: () => null,
        },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    };
    const i = { ...base, ...extra };
    i.options = { ...base.options, ...(extra.options || {}) };
    return i;
}
const tienePng = (p) => Buffer.isBuffer(p.files?.[0]?.attachment) && p.files[0].attachment[0] === 0x89;
const galeria = (p) => children(p).find((c) => c.type === 12);

function expectLegible(svg) {
    const tamanos = [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(tamanos.length).toBeGreaterThan(0);
    expect(Math.min(...tamanos)).toBeGreaterThanOrEqual(22);
    expect(svg).not.toMatch(/<text[^>]*opacity=/);
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
}

function azarFijo(...valores) {
    let k = 0;
    return jest.spyOn(Math, "random").mockImplementation(() => valores[k++ % valores.length]);
}

async function correrPpt(userId, jugada, duende, cantidad = 100) {
    azarFijo(duende, 0);
    const i = interaccion(userId, {
        options: { getString: (nombre) => (nombre === "jugada" ? jugada : null), getInteger: () => cantidad },
    });
    await pptJuego.run(null, i);
    return i;
}

async function correrDoble(userId, { ganancia = 100, azar = 0.2, juego = "ppt" } = {}) {
    dobleSistema.ofrecer(userId, juego, ganancia, { apuesta: 100, guildId: null });
    azarFijo(azar);
    const i = interaccion(userId, { customId: `casino_doble_${juego}` });
    await dobleJuego.handleButton(null, i);
    return i;
}

function bloquearDibujo(modulo) {
    const real = modulo.renderizarEscena;
    let soltar;
    let marcar;
    const bloqueo = new Promise((r) => {
        soltar = r;
    });
    const empezado = new Promise((r) => {
        marcar = r;
    });
    jest.spyOn(modulo, "renderizarEscena").mockImplementationOnce(async (vista) => {
        marcar();
        await bloqueo;
        return real(vista);
    });
    return { soltar, empezado };
}

afterEach(() => {
    jest.restoreAllMocks();
});

describe("adivinar dibujado", () => {
    test("cada ronda lleva su escena con la carta tapada y sin filtrarla en el texto ni en el adjunto", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const inicio = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, inicio);
        const v1 = inicio.editReply.mock.calls[0][0];
        expect(v1.flags & FLAG_V2).toBe(FLAG_V2);
        expect(v1.attachments).toEqual([]);
        expect(v1.files[0].name).toBe("adivinar.png");
        expect(tienePng(v1)).toBe(true);
        expect(galeria(v1).items[0].media.url).toBe("attachment://adivinar.png");
        expect(texto(v1)).not.toMatch(/A♦/);
        const svg1 = adivinarDibujo.dibujarEscena({
            estado: "jugando",
            ronda: 1,
            cartas: [{ valor: "A", palo: "♦" }],
            reveladas: 0,
            aciertos: 0,
            apuesta: 100,
        });
        expect(svg1).not.toContain("A de diamantes");
        expect(svg1).toContain('fill="#8b1e2d"');
        expectLegible(svg1);

        const pasos = [
            ["adivinar_color_rojo", 2, "A", /K♦/, "K"],
            ["adivinar_menor", 3, "K", /Q♦/, "Q"],
            ["adivinar_fuera", 4, "Q", /J♦/, "J"],
        ];
        for (const [id, ronda, revelada, textoOculto, valorOculto] of pasos) {
            const b = interaccion(u, { customId: id });
            await adivinar.handleButton(null, b);
            const p = b.update.mock.calls[0][0];
            expect(p.attachments).toEqual([]);
            expect(p.files[0].name).toBe("adivinar.png");
            expect(galeria(p).items[0].media.url).toBe("attachment://adivinar.png");
            expect(texto(p)).not.toMatch(textoOculto);
            const cartas = [
                { valor: "A", palo: "♦" },
                { valor: "K", palo: "♦" },
                { valor: "Q", palo: "♦" },
                { valor: "J", palo: "♦" },
            ].slice(0, ronda);
            const svg = adivinarDibujo.dibujarEscena({
                estado: "jugando",
                ronda,
                cartas,
                reveladas: ronda - 1,
                aciertos: ronda - 1,
                apuesta: 100,
            });
            expect(svg).toContain(`>${revelada}</text>`);
            expect(svg).not.toMatch(new RegExp(`>${valorOculto}</text>`));
            expectLegible(svg);
        }
        const fin = interaccion(u, { customId: "adivinar_palo_♦" });
        await adivinar.handleButton(null, fin);
        expect(galeria(fin.update.mock.calls[0][0]).items[0].media.url).toBe("attachment://adivinar.png");
        expect(texto(fin.update.mock.calls[0][0])).toMatch(/J♦/);
    });

    test("ganar, perder y retirarse se distinguen en la escena y pagan una sola vez", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const cartas = [
            { valor: "A", palo: "♦" },
            { valor: "K", palo: "♦" },
            { valor: "Q", palo: "♦" },
            { valor: "J", palo: "♦" },
        ];
        const gana = adivinarDibujo.dibujarEscena({
            estado: "ganado",
            ronda: 4,
            cartas,
            reveladas: 4,
            apuesta: 100,
            premio: 1995,
        });
        const pierde = adivinarDibujo.dibujarEscena({
            estado: "perdido",
            ronda: 2,
            cartas: cartas.slice(0, 2),
            reveladas: 2,
            apuesta: 100,
        });
        const retiro = adivinarDibujo.dibujarEscena({
            estado: "retirado",
            ronda: 3,
            cartas: cartas.slice(0, 3),
            reveladas: 2,
            aciertos: 2,
            apuesta: 100,
            ganancia: 200,
        });
        expect(gana).toContain("¡VICTORIA!");
        expect(gana).toContain('fill="#e3bd68"');
        expect(gana).toContain("Premio: 1.995 monedas");
        expect(pierde).toContain("PIERDES");
        expect(pierde).toContain('fill="#c8232c"');
        expect(pierde).toContain("La carta era K de diamantes");
        expect(retiro).toContain("RETIRADO");
        expect(retiro).toContain('fill="#2fb45a"');
        expect(retiro).toContain("Tras 2 aciertos");
        expect(retiro).toContain("Ganancia: 200 monedas");
        expect(retiro).not.toContain("Q de diamantes");
        for (const svg of [gana, pierde, retiro]) {
            expectLegible(svg);
            expect(svg).toContain("Color");
            expect(svg).not.toContain('stroke-width="0"');
        }
        expect(new Set([gana, pierde, retiro]).size).toBe(3);

        const u = jugador(1000);
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, i);
        for (const id of ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera", "adivinar_palo_♦"]) {
            const b = interaccion(u, { customId: id });
            await adivinar.handleButton(null, b);
        }
        expect(saldo(u)).toBe(2895);
        expect(filasCasino(u, "adivinar")).toHaveLength(1);

        const v = jugador(1000);
        const j = interaccion(v, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, j);
        for (const id of ["adivinar_color_rojo", "adivinar_menor", "adivinar_retirarse_3"]) {
            const b = interaccion(v, { customId: id });
            await adivinar.handleButton(null, b);
        }
        expect(saldo(v)).toBe(1200);
        expect(filasCasino(v, "adivinar")).toHaveLength(1);
    });

    test("si falla el dibujo, la subida o Discord, se cobra y paga igual una sola vez", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, i);
        jest.spyOn(adivinarDibujo, "renderizarEscena").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const fallo = interaccion(u, { customId: "adivinar_color_negro" });
        await adivinar.handleButton(null, fallo);
        const p = fallo.update.mock.calls[0][0];
        expect(fallo.update).toHaveBeenCalledTimes(1);
        expect(p.files).toBeUndefined();
        expect(p.attachments).toEqual([]);
        expect(texto(p)).toMatch(/Fin del juego/);
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "adivinar")).toHaveLength(1);

        const v = jugador(1000);
        const j = interaccion(v, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, j);
        let llamadas = 0;
        const update = jest.fn(async (payload) => {
            llamadas++;
            if (llamadas === 1 && payload.files) throw new Error("Discord no acepta el adjunto");
        });
        const subida = interaccion(v, { customId: "adivinar_color_negro", update });
        await adivinar.handleButton(null, subida);
        expect(update).toHaveBeenCalledTimes(2);
        expect(update.mock.calls[0][0].files).toHaveLength(1);
        expect(update.mock.calls[1][0].files).toBeUndefined();
        expect(update.mock.calls[1][0].attachments).toEqual([]);
        expect(texto(update.mock.calls[1][0])).toMatch(/Fin del juego/);
        expect(saldo(v)).toBe(900);
        expect(filasCasino(v, "adivinar")).toHaveLength(1);

        const w = jugador(1000);
        const k = interaccion(w, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, k);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const abajo = interaccion(w, { customId: "adivinar_color_negro", update: caido });
        await expect(adivinar.handleButton(null, abajo)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(w)).toBe(900);
        expect(filasCasino(w, "adivinar")).toHaveLength(1);
    });

    test("pulsar dos veces el palo con el dibujo asíncrono no paga dos veces", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, i);
        for (const id of ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera"]) {
            const b = interaccion(u, { customId: id });
            await adivinar.handleButton(null, b);
        }
        const { soltar, empezado } = bloquearDibujo(adivinarDibujo);
        const b1 = interaccion(u, { customId: "adivinar_palo_♦" });
        const b2 = interaccion(u, { customId: "adivinar_palo_♦" });
        const p1 = adivinar.handleButton(null, b1);
        const p2 = adivinar.handleButton(null, b2);
        await empezado;
        expect(b1.update).not.toHaveBeenCalled();
        expect(b2.update).not.toHaveBeenCalled();
        soltar();
        await Promise.all([p1, p2]);
        expect(b1.update).toHaveBeenCalledTimes(1);
        expect(b2.update).not.toHaveBeenCalled();
        expect(b2.reply.mock.calls[0][0].content).toMatch(/No tienes una partida activa/);
        expect(saldo(u)).toBe(2895);
        expect(filasCasino(u, "adivinar")).toHaveLength(1);
    });

    test("otra persona no puede jugar la partida ajena", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const a = jugador(1000);
        const b = jugador(1000);
        const i = interaccion(a, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, i);
        const ajeno = interaccion(b, {
            customId: "adivinar_color_rojo",
            message: { interaction: { user: { id: a } } },
        });
        await adivinar.handleButton(null, ajeno);
        expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
        expect(ajeno.update).not.toHaveBeenCalled();
        expect(adivinar.__test.partidas.has(a)).toBe(true);
        expect(saldo(b)).toBe(1000);
        const propio = interaccion(a, { customId: "adivinar_color_rojo" });
        await adivinar.handleButton(null, propio);
        expect(propio.update).toHaveBeenCalledTimes(1);
        adivinar.__test.partidas.delete(a);
        activeGames.cerrar(a, "adivinar");
    });

    test("una partida abandonada se liquida y tras un reinicio se devuelve lo apostado", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, i);
        adivinar.__test.partidas.get(u).ultimaAccion = Date.now() - activeGames.ABANDON_MS - 1000;
        adivinar.limpiarAbandonadas();
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "adivinar")).toHaveLength(1);
        const viejo = interaccion(u, { customId: "adivinar_color_rojo" });
        await adivinar.handleButton(null, viejo);
        expect(viejo.reply.mock.calls[0][0].content).toMatch(/No tienes una partida activa/);

        const v = jugador(1000);
        const j = interaccion(v, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await adivinar.run(null, j);
        adivinar.__test.partidas.delete(v);
        expect(activeGames.reembolsarPendientes()).toBeGreaterThanOrEqual(1);
        expect(saldo(v)).toBe(1000);
        expect(db.prepare("SELECT COUNT(*) AS n FROM casino_partidas_activas WHERE userId = ?").get(v).n).toBe(0);
        const tras = interaccion(v, { customId: "adivinar_color_rojo" });
        await adivinar.handleButton(null, tras);
        expect(tras.reply.mock.calls[0][0].content).toMatch(/No tienes una partida activa/);
    });
});

describe("rasca dibujado", () => {
    const cartonUvas = ["🍇", "🍒", "🍋", "🍊", "🍇", "🍋", "🍒", "🍊", "🍇"];
    const cartonMalo = ["🍒", "🍋", "🍊", "🍒", "🔔", "💎", "🍋", "⭐", "🍊"];

    test("el cartón resalta las tres casillas ganadoras y se lee sin textos pequeños", () => {
        const gana = rascaDibujo.dibujarEscena({
            carton: cartonUvas,
            resultado: { simbolo: "🍇", nombre: "Uvas", multiplicador: 8 },
            apuesta: 100,
            gananciaTotal: 800,
            neto: 700,
        });
        expect(gana).toContain("TRES UVAS");
        expect(gana).toContain("×8");
        expect(gana).toContain("+700 netos");
        expect((gana.match(/stroke-width="7"/g) || []).length).toBe(3);
        expect(gana).not.toContain("SIN PREMIO");
        expectLegible(gana);
        const pierde = rascaDibujo.dibujarEscena({
            carton: cartonMalo,
            resultado: null,
            apuesta: 100,
            gananciaTotal: 0,
            neto: -100,
        });
        expect(pierde).toContain("SIN PREMIO");
        expect(pierde).toContain("-100");
        expect(pierde).toContain("apuesta perdida");
        expect(pierde).not.toContain('stroke-width="7"');
        expectLegible(pierde);
        const diamantes = rascaDibujo.dibujarEscena({
            carton: ["💎", "🍋", "🍊", "🍇", "💎", "🍒", "⭐", "🔔", "💎"],
            resultado: { simbolo: "💎", nombre: "Diamante", multiplicador: 30 },
            apuesta: 100,
            gananciaTotal: 3000,
            neto: 2900,
        });
        expect(diamantes).toContain("TRES DIAMANTES");
        expect(diamantes).toContain("+2.900 netos");
        for (const [nombre, plural] of [
            ["Cereza", "CEREZAS"],
            ["Limón", "LIMONES"],
            ["Naranja", "NARANJAS"],
            ["Uvas", "UVAS"],
            ["Campana", "CAMPANAS"],
            ["Diamante", "DIAMANTES"],
            ["Estrella", "ESTRELLAS"],
        ]) {
            const svg = rascaDibujo.dibujarEscena({
                carton: ["⭐", "🍋", "🍊", "🍇", "⭐", "🍒", "🍋", "🔔", "⭐"],
                resultado: { simbolo: "⭐", nombre, multiplicador: 2 },
                apuesta: 100,
                gananciaTotal: 200,
                neto: 100,
            });
            expect(svg).toContain(`TRES ${plural}`);
        }
    });

    test("ganar y perder llevan rasca.png con su texto y se cobran y pagan una vez", async () => {
        azarFijo(0.75);
        const u = jugador(1000);
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await rascaJuego.run(null, i);
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        const p = i.editReply.mock.calls[0][0];
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.attachments).toEqual([]);
        expect(p.files[0].name).toBe("rasca.png");
        expect(tienePng(p)).toBe(true);
        expect(galeria(p).items[0].media.url).toBe("attachment://rasca.png");
        expect(texto(p)).toMatch(/Cereza/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "rasca")).toHaveLength(1);

        jest.restoreAllMocks();
        azarFijo(0.1);
        const v = jugador(1000);
        const j = interaccion(v, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await rascaJuego.run(null, j);
        const q = j.editReply.mock.calls[0][0];
        expect(q.files[0].name).toBe("rasca.png");
        expect(texto(q)).toMatch(/Sin premio/);
        expect(saldo(v)).toBe(900);
        expect(filasCasino(v, "rasca")).toHaveLength(1);
    });

    test("si falla el dibujo, la subida o Discord, se cobra y paga igual una sola vez", async () => {
        azarFijo(0.75);
        const u = jugador(1000);
        jest.spyOn(rascaDibujo, "renderizarEscena").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const i = interaccion(u, { options: { getInteger: (n) => (n === "apuesta" ? 100 : null) } });
        await rascaJuego.run(null, i);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const p = i.editReply.mock.calls[0][0];
        expect(p.files).toBeUndefined();
        expect(texto(p)).toMatch(/Cereza/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "rasca")).toHaveLength(1);

        jest.restoreAllMocks();
        azarFijo(0.75);
        const v = jugador(1000);
        let llamadas = 0;
        const editReply = jest.fn(async (payload) => {
            llamadas++;
            if (llamadas === 1 && payload.files) throw new Error("Discord no acepta el adjunto");
        });
        await rascaJuego.run(null, interaccion(v, { editReply, options: { getInteger: () => 100 } }));
        expect(editReply).toHaveBeenCalledTimes(2);
        expect(editReply.mock.calls[0][0].files).toHaveLength(1);
        expect(editReply.mock.calls[1][0].files).toBeUndefined();
        expect(texto(editReply.mock.calls[1][0])).toMatch(/Cereza/);
        expect(saldo(v)).toBe(1100);
        expect(filasCasino(v, "rasca")).toHaveLength(1);

        jest.restoreAllMocks();
        azarFijo(0.75);
        const w = jugador(1000);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await expect(
            rascaJuego.run(null, interaccion(w, { editReply: caido, options: { getInteger: () => 100 } })),
        ).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(w)).toBe(1100);
        expect(filasCasino(w, "rasca")).toHaveLength(1);
    });
});

describe("piedra, papel o tijera dibujado", () => {
    test("las manos, el aro del ganador y el marcador al mejor de 3 se distinguen en la escena", () => {
        const base = { modo: "unica", jugadaUsuario: "piedra", jugadaDuende: "tijera", final: true };
        const gana = pptDibujo.dibujarEscena({ ...base, resultado: "victoria", tipoMano: "victoria" });
        const pierde = pptDibujo.dibujarEscena({
            ...base,
            jugadaDuende: "papel",
            resultado: "derrota",
            tipoMano: "derrota",
        });
        const empata = pptDibujo.dibujarEscena({
            ...base,
            jugadaDuende: "piedra",
            resultado: "empate",
            tipoMano: "empate",
        });
        expect(gana).toContain("¡GANASTE!");
        expect(gana).toContain('stroke="#7dffa8" stroke-width="8"');
        expect(gana).toContain('aria-label="PIEDRA"');
        expect(gana).toContain('aria-label="TIJERA"');
        expect(pierde).toContain("PIERDES");
        expect(pierde).toContain('fill="#ff8a8a"');
        expect(empata).toContain("EMPATE");
        expect((empata.match(/stroke="#e3bd68" stroke-width="5"/g) || []).length).toBe(2);
        for (const svg of [gana, pierde, empata]) {
            expectLegible(svg);
            expect(svg).toContain("PIEDRA, PAPEL O TIJERA");
            expect(svg).toContain("EL DUENDE");
            expect(svg).toContain('cx="180"');
            expect(svg).toContain('cx="520"');
        }
        const mano = pptDibujo.dibujarEscena({
            modo: "serie",
            final: false,
            mano: 2,
            ganadas: 1,
            perdidas: 0,
            jugadaUsuario: "papel",
            jugadaDuende: "piedra",
            tipoMano: "victoria",
            resultado: "victoria",
        });
        expect(mano).toContain("AL MEJOR DE 3 · MANO 2");
        expect(mano).toContain("GANAS LA MANO");
        expect(mano).toContain("1 — 0");
        expect(mano).toContain('aria-label="PAPEL"');
        const final = pptDibujo.dibujarEscena({
            modo: "serie",
            final: true,
            mano: 3,
            ganadas: 1,
            perdidas: 1,
            jugadaUsuario: "piedra",
            jugadaDuende: "piedra",
            tipoMano: "empate",
            resultado: "empate",
        });
        expect(final).toContain("AL MEJOR DE 3 · FINAL");
        expect(final).toContain("SERIE EMPATADA");
        expect(final).toContain("1 — 1");
        expectLegible(mano);
        expectLegible(final);
    });

    test("una mano con su escena paga y registra una sola vez", async () => {
        const u = jugador(1000);
        const i = await correrPpt(u, "piedra", 0.7);
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        const p = i.editReply.mock.calls[0][0];
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.attachments).toEqual([]);
        expect(p.files[0].name).toBe("ppt.png");
        expect(tienePng(p)).toBe(true);
        expect(galeria(p).items[0].media.url).toBe("attachment://ppt.png");
        expect(texto(p)).toMatch(/¡Ganaste!/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "ppt")).toHaveLength(1);

        jest.restoreAllMocks();
        const v = jugador(1000);
        const perder = await correrPpt(v, "piedra", 0.4);
        expect(texto(perder.editReply.mock.calls[0][0])).toMatch(/Perdiste/);
        expect(saldo(v)).toBe(900);
        expect(filasCasino(v, "ppt")).toHaveLength(1);

        jest.restoreAllMocks();
        const w = jugador(1000);
        const empate = await correrPpt(w, "piedra", 0.1);
        expect(texto(empate.editReply.mock.calls[0][0])).toMatch(/Empate/);
        expect(saldo(w)).toBe(1000);
    });

    test("si falla el dibujo, la subida o Discord, se cobra y paga igual una sola vez", async () => {
        const u = jugador(1000);
        jest.spyOn(pptDibujo, "renderizarEscena").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const i = await correrPpt(u, "piedra", 0.7);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(i.editReply.mock.calls[0][0].files).toBeUndefined();
        expect(texto(i.editReply.mock.calls[0][0])).toMatch(/¡Ganaste!/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "ppt")).toHaveLength(1);

        jest.restoreAllMocks();
        const v = jugador(1000);
        azarFijo(0.7, 0);
        let llamadas = 0;
        const editReply = jest.fn(async (payload) => {
            llamadas++;
            if (llamadas === 1 && payload.files) throw new Error("Discord no acepta el adjunto");
        });
        await pptJuego.run(null, interaccion(v, { editReply, options: { getString: () => "piedra", getInteger: () => 100 } }));
        expect(editReply).toHaveBeenCalledTimes(2);
        expect(editReply.mock.calls[0][0].files).toHaveLength(1);
        expect(editReply.mock.calls[1][0].files).toBeUndefined();
        expect(saldo(v)).toBe(1100);
        expect(filasCasino(v, "ppt")).toHaveLength(1);

        jest.restoreAllMocks();
        const w = jugador(1000);
        azarFijo(0.7, 0);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await expect(
            pptJuego.run(null, interaccion(w, { editReply: caido, options: { getString: () => "piedra", getInteger: () => 100 } })),
        ).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(w)).toBe(1100);
        expect(filasCasino(w, "ppt")).toHaveLength(1);
    });

    test("la serie al mejor de 3 lleva su escena, doble clic no repite cobro y una abandonada se devuelve", async () => {
        azarFijo(0.7, 0.7);
        const u = jugador(1000);
        const { soltar, empezado } = bloquearDibujo(pptDibujo);
        const i1 = interaccion(u, { customId: "casino_ppt3_ini_100_piedra" });
        const i2 = interaccion(u, { customId: "casino_ppt3_ini_100_piedra" });
        const p1 = pptSerieJuego.handleButton(null, i1);
        const p2 = pptSerieJuego.handleButton(null, i2);
        await empezado;
        expect(i1.update).not.toHaveBeenCalled();
        expect(i2.update).not.toHaveBeenCalled();
        soltar();
        await Promise.all([p1, p2]);
        expect(i1.update).toHaveBeenCalledTimes(1);
        expect(i2.update).not.toHaveBeenCalled();
        expect(i2.reply.mock.calls[0][0].content).toMatch(/Ya tienes una serie/);
        expect(saldo(u)).toBe(900);
        expect(galeria(i1.update.mock.calls[0][0]).items[0].media.url).toBe("attachment://ppt.png");
        expect(texto(i1.update.mock.calls[0][0])).toContain("Marcador:** tú 1 – 0 Duende");

        const { soltar: soltarFin, empezado: empezadoFin } = bloquearDibujo(pptDibujo);
        const s1 = interaccion(u, { customId: "casino_ppt3_sig_piedra" });
        const s2 = interaccion(u, { customId: "casino_ppt3_sig_piedra" });
        const q1 = pptSerieJuego.handleButton(null, s1);
        const q2 = pptSerieJuego.handleButton(null, s2);
        await empezadoFin;
        soltarFin();
        await Promise.all([q1, q2]);
        expect(s1.update).toHaveBeenCalledTimes(1);
        expect(s1.update.mock.calls[0][0].files[0].name).toBe("ppt.png");
        expect(texto(s1.update.mock.calls[0][0])).toContain("Ganaste la serie");
        expect(s2.update).toHaveBeenCalledTimes(1);
        expect(s2.update.mock.calls[0][0].files).toBeUndefined();
        expect(s2.update.mock.calls[0][0].attachments).toEqual([]);
        expect(texto(s2.update.mock.calls[0][0])).toContain("ya no está en curso");
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "ppt")).toHaveLength(1);

        const v = jugador(1000);
        azarFijo(0.4);
        const ini = interaccion(v, { customId: "casino_ppt3_ini_100_piedra" });
        await pptSerieJuego.handleButton(null, ini);
        const serie = pptSerieSistema.de(v);
        serie.ultimaAccion = Date.now() - activeGames.ABANDON_MS - 1000;
        expect(pptSerieSistema.limpiarAbandonadas()).toBeGreaterThanOrEqual(1);
        expect(saldo(v)).toBe(1000);
        const tras = interaccion(v, { customId: "casino_ppt3_sig_piedra" });
        await pptSerieJuego.handleButton(null, tras);
        expect(texto(tras.update.mock.calls[0][0])).toContain("ya no está en curso");
        expect(tras.update.mock.calls[0][0].files).toBeUndefined();
        expect(tras.update.mock.calls[0][0].attachments).toEqual([]);
    });

    test("si falla la subida o Discord al cerrar la serie, se cobra y paga igual una sola vez", async () => {
        const u = jugador(1000);
        azarFijo(0.7, 0.7);
        await pptSerieJuego.handleButton(null, interaccion(u, { customId: "casino_ppt3_ini_100_piedra" }));
        let llamadas = 0;
        const update = jest.fn(async (payload) => {
            llamadas++;
            if (llamadas === 1 && payload.files) throw new Error("Discord no acepta el adjunto");
        });
        const fin = interaccion(u, { customId: "casino_ppt3_sig_piedra", update });
        await pptSerieJuego.handleButton(null, fin);
        expect(update).toHaveBeenCalledTimes(2);
        expect(update.mock.calls[0][0].files).toHaveLength(1);
        expect(update.mock.calls[1][0].files).toBeUndefined();
        expect(update.mock.calls[1][0].attachments).toEqual([]);
        expect(texto(update.mock.calls[1][0])).toContain("Ganaste la serie");
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "ppt")).toHaveLength(1);

        jest.restoreAllMocks();
        const v = jugador(1000);
        azarFijo(0.7, 0.7);
        await pptSerieJuego.handleButton(null, interaccion(v, { customId: "casino_ppt3_ini_100_piedra" }));
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await pptSerieJuego.handleButton(null, interaccion(v, { customId: "casino_ppt3_sig_piedra", update: caido }));
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(v)).toBe(1100);
        expect(filasCasino(v, "ppt")).toHaveLength(1);
    });

    test("otra persona no puede tocar la serie ajena", async () => {
        const u = jugador(1000);
        const otro = jugador(1000);
        azarFijo(0.7);
        await pptSerieJuego.handleButton(null, interaccion(u, { customId: "casino_ppt3_ini_100_piedra" }));
        const ajeno = interaccion(otro, {
            customId: "casino_ppt3_sig_piedra",
            message: { interaction: { user: { id: u } } },
        });
        await pptSerieJuego.handleButton(null, ajeno);
        expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
        expect(ajeno.update).not.toHaveBeenCalled();
        expect(saldo(otro)).toBe(1000);
        expect(pptSerieSistema.de(u)).not.toBeNull();
        pptSerieSistema.abandonar(u);
    });

    test("al empezar la serie registra el nombre real de la persona", async () => {
        const u = jugador(1000);
        azarFijo(0.7);
        const i = interaccion(u, {
            customId: "casino_ppt3_ini_100_piedra",
            user: { id: u, username: "Ana", tag: "Ana#1" },
        });
        await pptSerieJuego.handleButton(null, i);
        expect(db.prepare("SELECT nombre, tag FROM usuarios WHERE id = ?").get(u)).toEqual({ nombre: "Ana", tag: "Ana#1" });
        pptSerieSistema.abandonar(u);
    });
});

describe("doble o nada dibujado", () => {
    test("la moneda y el resultado distinguen cara y cruz sin textos pequeños", () => {
        const gana = dobleDibujo.dibujarEscena({ gana: true, ganancia: 500 });
        const pierde = dobleDibujo.dibujarEscena({ gana: false, ganancia: 500 });
        expect(gana).toContain("DOBLE O NADA");
        expect(gana).toContain("¡CARA! 500 → 1.000");
        expect(gana).toContain('fill="#7dffa8"');
        expect(gana).toContain(">C</text>");
        expect(pierde).toContain("¡CRUZ! pierdes 500");
        expect(pierde).toContain('fill="#ff8a8a"');
        expect(pierde).toContain(">X</text>");
        expect(gana).not.toContain("¡CRUZ!");
        expect(pierde).not.toContain("¡CARA!");
        expectLegible(gana);
        expectLegible(pierde);
        const larga = dobleDibujo.dibujarEscena({ gana: true, ganancia: 100000 });
        expect(larga).toContain("¡CARA! 100.000 → 200.000");
        expectLegible(larga);
    });

    test("ganar y perder llevan doble-o-nada.png y se cobran y pagan una sola vez", async () => {
        const u = jugador(1000);
        const i = await correrDoble(u, { ganancia: 100, azar: 0.2 });
        const p = i.update.mock.calls[0][0];
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(p.attachments).toEqual([]);
        expect(p.files[0].name).toBe("doble-o-nada.png");
        expect(tienePng(p)).toBe(true);
        expect(galeria(p).items[0].media.url).toBe("attachment://doble-o-nada.png");
        expect(texto(p)).toMatch(/¡Doble!/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "doble_o_nada")).toHaveLength(1);

        jest.restoreAllMocks();
        const v = jugador(1000);
        const j = await correrDoble(v, { ganancia: 100, azar: 0.8 });
        const q = j.update.mock.calls[0][0];
        expect(q.files[0].name).toBe("doble-o-nada.png");
        expect(texto(q)).toMatch(/Perdiste el doble o nada/);
        expect(saldo(v)).toBe(900);
        expect(filasCasino(v, "doble_o_nada")).toHaveLength(1);
    });

    test("si falla el dibujo, la subida o Discord, se cobra y paga igual una sola vez", async () => {
        const u = jugador(1000);
        jest.spyOn(dobleDibujo, "renderizarEscena").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const i = await correrDoble(u, { ganancia: 100, azar: 0.2 });
        expect(i.update).toHaveBeenCalledTimes(1);
        expect(i.update.mock.calls[0][0].files).toBeUndefined();
        expect(i.update.mock.calls[0][0].attachments).toEqual([]);
        expect(texto(i.update.mock.calls[0][0])).toMatch(/¡Doble!/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "doble_o_nada")).toHaveLength(1);

        jest.restoreAllMocks();
        const v = jugador(1000);
        dobleSistema.ofrecer(v, "ppt", 100, { apuesta: 100, guildId: null });
        azarFijo(0.2);
        let llamadas = 0;
        const update = jest.fn(async (payload) => {
            llamadas++;
            if (llamadas === 1 && payload.files) throw new Error("Discord no acepta el adjunto");
        });
        await dobleJuego.handleButton(null, interaccion(v, { customId: "casino_doble_ppt", update }));
        expect(update).toHaveBeenCalledTimes(2);
        expect(update.mock.calls[0][0].files).toHaveLength(1);
        expect(update.mock.calls[1][0].files).toBeUndefined();
        expect(update.mock.calls[1][0].attachments).toEqual([]);
        expect(saldo(v)).toBe(1100);
        expect(filasCasino(v, "doble_o_nada")).toHaveLength(1);

        jest.restoreAllMocks();
        const w = jugador(1000);
        dobleSistema.ofrecer(w, "ppt", 100, { apuesta: 100, guildId: null });
        azarFijo(0.2);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await dobleJuego.handleButton(null, interaccion(w, { customId: "casino_doble_ppt", update: caido }));
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(w)).toBe(1100);
        expect(filasCasino(w, "doble_o_nada")).toHaveLength(1);
    });

    test("pulsar dos veces seguidas con el dibujo asíncrono no paga dos veces; caducada u otra persona no juegan", async () => {
        const u = jugador(1000);
        dobleSistema.ofrecer(u, "ppt", 100, { apuesta: 100, guildId: null });
        azarFijo(0.2);
        const { soltar, empezado } = bloquearDibujo(dobleDibujo);
        const b1 = interaccion(u, { customId: "casino_doble_ppt" });
        const b2 = interaccion(u, { customId: "casino_doble_ppt" });
        const p1 = dobleJuego.handleButton(null, b1);
        const p2 = dobleJuego.handleButton(null, b2);
        await empezado;
        expect(b1.update).not.toHaveBeenCalled();
        soltar();
        await Promise.all([p1, p2]);
        expect(b1.update).toHaveBeenCalledTimes(1);
        expect(b2.update).not.toHaveBeenCalled();
        expect(b2.reply.mock.calls[0][0].content).toMatch(/ya no está disponible/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u, "doble_o_nada")).toHaveLength(1);

        const v = jugador(1000);
        dobleSistema.ofrecer(v, "ppt", 100, { apuesta: 100, guildId: null, ahora: Date.now() - dobleSistema.TTL_MS - 1000 });
        const caducada = interaccion(v, { customId: "casino_doble_ppt" });
        await dobleJuego.handleButton(null, caducada);
        expect(caducada.reply.mock.calls[0][0].content).toMatch(/ya no está disponible/);
        expect(saldo(v)).toBe(1000);
        expect(filasCasino(v, "doble_o_nada")).toHaveLength(0);

        const w = jugador(1000);
        dobleSistema.ofrecer(w, "ppt", 100, { apuesta: 100, guildId: null });
        const ajena = interaccion(w, {
            customId: "casino_doble_ppt",
            message: { interaction: { user: { id: "otra-persona" } } },
        });
        await dobleJuego.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
        expect(ajena.update).not.toHaveBeenCalled();
        expect(dobleSistema.oferta(w, "ppt")).not.toBeNull();
        expect(saldo(w)).toBe(1000);
        dobleSistema.cancelar(w);
    });
});

describe("al cambiar a otra pantalla no queda la imagen vieja", () => {
    test("cambiar desde el resultado a la portada manda attachments vacío y la cabecera nueva", async () => {
        const u = jugador(1000);
        const i = interaccion(u, { customId: "casino_home" });
        await juegos.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.attachments).toEqual([]);
        expect(payload.files.map((f) => f.name)).toEqual(["casino-portada.png"]);
    });

    test("cambiar desde el resultado a otra pantalla sin imagen no manda ficheros", async () => {
        const u = jugador(1000);
        const i = interaccion(u, { customId: "casino_stats" });
        await juegos.handleButton(null, i);
        expect(i.update).toHaveBeenCalledTimes(1);
        expect(i.update.mock.calls[0][0].attachments).toEqual([]);
        expect(i.update.mock.calls[0][0].files).toBeUndefined();
    });
});
