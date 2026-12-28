// Blackjack con la mesa dibujada (#1006): cada jugada lleva su imagen, las situaciones se dibujan sin salirse,
// y si falla el dibujo, la subida o Discord no responde, la partida sigue y se cobra y paga una sola vez.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const bj = require("../src/systems/blackjack");
const activeGames = require("../src/systems/activeGames");
const blackjack = require("../src/juegos/casino/blackjack");
const dibujoMesa = require("../src/juegos/casino/blackjackDibujo");
const { partidasBJ } = require("../src/juegos/casino/blackjackMesa");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, children } = require("./helpers/v2");
const { responderConMesa } = require("../src/juegos/casino/blackjackRespuesta");

const realNuevaPartida = bj.nuevaPartida;
let n = 0;

function jugador(efectivo = 1000) {
    const id = `bj-dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const saldo = (id) => dinero.efectivo(id);
const filasCasino = (id) => db.prepare("SELECT resultado, detalle FROM casino WHERE userId = ? AND juego = 'blackjack'").all(id);

const c = (value) => ({ value, suit: "♠️", display: value === 11 ? "A♠️" : `${value}♠️` });
function conBaraja(valores) {
    jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) =>
        realNuevaPartida({
            ...o,
            baraja: valores.map(c),
            rng: () => 0,
        }),
    );
}

function interaccion(userId, extra = {}) {
    const respuestas = [];
    const i = {
        respuestas,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId: null,
        message: { interaction: { user: { id: userId } } },
        options: { getInteger: () => 100, getString: () => null, getBoolean: () => null, getUser: () => null },
        reply: jest.fn(async (p) => respuestas.push(p)),
        update: jest.fn(async (p) => respuestas.push(p)),
        ...extra,
    };
    if (!extra.message) i.message = { interaction: { user: { id: userId } } };
    return i;
}
const ultima = (i) => i.respuestas.at(-1);
const galeria = (payload) => children(payload).find((c2) => c2.type === 12);
const tienePng = (payload) => Buffer.isBuffer(payload.files?.[0]?.attachment) && payload.files[0].attachment[0] === 0x89;

async function empezar(userId, extra = {}) {
    const i = interaccion(userId, extra);
    await blackjack.run(null, i);
    return i;
}
async function pulsar(userId, customId, extra = {}) {
    const i = interaccion(userId, { customId, ...extra });
    await blackjack.handleButton(null, i);
    return i;
}

afterEach(() => {
    jest.restoreAllMocks();
    for (const userId of Object.keys(partidasBJ)) {
        activeGames.cerrar(userId, "blackjack");
        delete partidasBJ[userId];
    }
});

describe("la mesa dibujada en el mensaje", () => {
    test("el reparto y cada jugada llevan galería V2, adjunto nuevo y attachments vacío al editar", async () => {
        const u = jugador(1000);
        conBaraja([10, 9, 10, 6, 10]);
        const inicio = await empezar(u);
        const reparto = ultima(inicio);
        expect(reparto.flags & FLAG_V2).toBe(FLAG_V2);
        expect(reparto.attachments).toEqual([]);
        expect(reparto.files).toHaveLength(1);
        expect(reparto.files[0].name).toBe("mesa.png");
        expect(tienePng(reparto)).toBe(true);
        expect(galeria(reparto).items.map((it) => it.media.url)).toEqual(["attachment://mesa.png"]);
        expect(texto(reparto)).toMatch(/Tus cartas: 10♠️ 9♠️/);
        expect(texto(reparto)).toMatch(/Apuesta: \*\*100\*\* monedas/);
        expect(texto(reparto)).toMatch(/Saldo actual: \*\*900\*\* monedas/);

        const fin = await pulsar(u, "bj_stand");
        const resultado = ultima(fin);
        expect(resultado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(resultado.attachments).toEqual([]);
        expect(tienePng(resultado)).toBe(true);
        expect(galeria(resultado).items[0].media.url).toBe("attachment://mesa.png");
        expect(texto(resultado)).toMatch(/¡Ganaste! Has ganado `200` monedas/);
        expect(texto(resultado)).toMatch(/Saldo actual: \*\*1\.?100\*\* monedas/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("todas las situaciones se dibujan, también las manos largas y separadas, sin salirse del lienzo", () => {
        const manoLarga = Array.from({ length: 9 }, (_, i) => ({
            value: 2,
            suit: ["♠️", "♥️", "♦️", "♣️"][i % 4],
            display: `2${["♠️", "♥️", "♦️", "♣️"][i % 4]}`,
        }));
        const crupier = [
            { value: 10, suit: "♣️", display: "10♣️" },
            { value: 7, suit: "♦️", display: "7♦️" },
        ];
        const base = { apuesta: 100, guildId: null, baraja: [], rng: () => 0 };
        const normal = { ...base, userHand: [c(10), c(7)], botHand: crupier, split: false };
        const vistas = [
            dibujoMesa.vistaJugando(normal, { valor: 17 }),
            dibujoMesa.vistaSeguro(normal),
            dibujoMesa.vistaFinal(normal, { userVal: 17, botVal: 17, resultado: "empate", accion: "plantarse" }),
            dibujoMesa.vistaFinal(normal, { userVal: 21, botVal: 26, resultado: "gana", accion: "doblar" }),
            dibujoMesa.vistaPasada(normal, 25),
            dibujoMesa.vistaRendirse(normal),
            dibujoMesa.vistaNatural({ ...normal, userHand: [c(11), c(10)] }, "blackjack"),
            dibujoMesa.vistaJugando({ ...normal, userHand: manoLarga, split: false }, { valor: 18 }),
            dibujoMesa.vistaJugando({
                ...normal,
                split: true,
                userHand: [c(8), c(8)],
                hands: [manoLarga.slice(0, 6), manoLarga.slice(2, 9)],
                handResults: [{ result: "stand", value: 12 }],
                currentHand: 1,
                splitApuesta: 100,
            }),
            dibujoMesa.vistaSplitFinal(
                { ...normal, split: true },
                {
                    botVal: 17,
                    centro: "¡Doble Victoria!",
                    manos: [
                        { cartas: manoLarga.slice(0, 6), valor: 18, resultado: "gana", blackjack: false },
                        { cartas: manoLarga.slice(2, 9), valor: 17, resultado: "empate", blackjack: false },
                    ],
                },
            ),
        ];
        for (const vista of vistas) {
            const svg = dibujoMesa.dibujarMesa(vista);
            expect(svg.startsWith("<svg")).toBe(true);
            expect(svg).not.toMatch(/[♠♥♦♣]/);
            const transformaciones = [...svg.matchAll(/translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/g)].map((m) =>
                m.slice(1).map(Number),
            );
            expect(transformaciones.length).toBeGreaterThan(0);
            for (const [x, y, escala] of transformaciones) {
                expect(x).toBeGreaterThanOrEqual(0);
                expect(x + 92 * escala).toBeLessThanOrEqual(700.01);
                expect(y + 128 * escala).toBeLessThanOrEqual(dibujoMesa.ALTO_SPLIT + 0.01);
            }
        }
        // La carta oculta boca abajo y la mano activa marcada.
        const oculta = dibujoMesa.dibujarMesa(dibujoMesa.vistaJugando(normal, { valor: 17 }));
        expect(oculta).toContain('fill="#8b1e2d"');
        const separada = dibujoMesa.dibujarMesa(
            dibujoMesa.vistaJugando({
                ...normal,
                split: true,
                hands: [
                    [c(8), c(3)],
                    [c(8), c(10)],
                ],
                handResults: [],
                currentHand: 0,
                splitApuesta: 100,
            }),
        );
        expect(separada).toContain("MANO 1 · 11");
        expect(separada).toContain("MANO 2 · 8");
        expect(separada).toContain('fill="#e3bd68"');
        // El centro fijo sigue tenue; los estados y resultados van grandes y a plena opacidad sobre pastilla.
        expect(oculta).toContain('font-size="15"');
        expect(oculta).toContain("EL BLACKJACK PAGA 3 A 2");
        const ganada = dibujoMesa.dibujarMesa(
            dibujoMesa.vistaFinal(normal, { userVal: 21, botVal: 26, resultado: "gana", accion: "plantarse" }),
        );
        expect(ganada).toContain('font-size="32"');
        expect(ganada).toContain("¡GANASTE!");
        expect(ganada).toContain('fill="#e3bd68"');
        const perdida = dibujoMesa.dibujarMesa(dibujoMesa.vistaFinal(normal, { userVal: 17, botVal: 19, resultado: "pierde" }));
        expect(perdida).toContain('fill="#c8232c"');
        expect(perdida).toContain("PIERDES");
        const largo = dibujoMesa.dibujarMesa(
            dibujoMesa.vistaNatural({ ...normal, userHand: [c(10), c(7)], botHand: [c(11), c(10)] }, "derrota_blackjack"),
        );
        expect(largo).toContain("EL CRUPIER TIENE BLACKJACK");
        const pildora = /<rect x="([\d.]+)" y="200" width="([\d.]+)" height="36"/.exec(largo);
        expect(pildora).not.toBeNull();
        expect(Number(pildora[1])).toBeGreaterThanOrEqual(0);
        expect(Number(pildora[1]) + Number(pildora[2])).toBeLessThanOrEqual(700.01);
    });

    test("el split va apilado y centrado a todo el ancho, con la mano activa marcada", () => {
        const normal = {
            apuesta: 100,
            guildId: null,
            baraja: [],
            rng: () => 0,
            botHand: [c(10), c(7)],
            split: true,
            userHand: [c(8), c(8)],
            hands: [
                [c(8), c(3)],
                [c(8), c(10)],
            ],
            handResults: [],
            currentHand: 0,
            splitApuesta: 100,
        };
        const svg = dibujoMesa.dibujarMesa(dibujoMesa.vistaJugando(normal));
        expect(svg).toContain("MANO 1 · 11");
        expect(svg).toContain("MANO 2 · 8");
        const ys = [...svg.matchAll(/translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/g)].map((m) => ({
            x: Number(m[1]),
            y: Number(m[2]),
            escala: Number(m[3]),
        }));
        const primeraFila = ys.filter((p) => p.y === 276);
        const segundaFila = ys.filter((p) => p.y === 442);
        expect(primeraFila).toHaveLength(2);
        expect(segundaFila).toHaveLength(2);
        for (const fila of [primeraFila, segundaFila]) {
            const centro = fila.reduce((suma, p) => suma + p.x + (92 * p.escala) / 2, 0) / fila.length;
            expect(centro).toBeCloseTo(350, 0);
        }
    });
});

describe("fallos del dibujo, de la subida y de Discord", () => {
    test("si falla el dibujo, la partida sigue y se cobra y paga una sola vez", async () => {
        const u = jugador(1000);
        conBaraja([10, 9, 10, 6, 10]);
        await empezar(u);
        jest.spyOn(dibujoMesa, "renderizarMesa").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const fin = await pulsar(u, "bj_stand");
        const payload = ultima(fin);
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toMatch(/¡Ganaste!/);
        expect(texto(payload)).toMatch(/Saldo actual: \*\*1\.?100\*\* monedas/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("si falla la subida, reintenta con el texto sin adjunto y no paga dos veces", async () => {
        const u = jugador(1000);
        conBaraja([10, 9, 10, 6, 10]);
        await empezar(u);
        const llamadas = [];
        const update = jest.fn(async (p) => {
            llamadas.push(p);
            if (llamadas.length === 1 && p.files) throw new Error("Discord no acepta el adjunto");
        });
        const fin = interaccion(u, { customId: "bj_stand", update });
        await blackjack.handleButton(null, fin);
        expect(llamadas).toHaveLength(2);
        expect(llamadas[0].files).toHaveLength(1);
        expect(llamadas[1].files).toBeUndefined();
        expect(llamadas[1].attachments).toEqual([]);
        expect(texto(llamadas[1])).toMatch(/¡Ganaste!/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("el respaldo sin imagen al editar limpia los adjuntos anteriores", async () => {
        const update = jest.fn(async () => {});
        await responderConMesa({ update }, "update", { payload: { content: "Resultado sin imagen" }, vista: null });
        const payload = update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(texto(payload)).toContain("Resultado sin imagen");
    });

    test("si Discord no responde, no lanza y la partida termina cobrando o pagando una vez", async () => {
        const u = jugador(1000);
        conBaraja([10, 9, 10, 6, 10]);
        await empezar(u);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const fin = interaccion(u, { customId: "bj_stand", update: caido });
        await expect(blackjack.handleButton(null, fin)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
        // Y se puede empezar otra partida.
        conBaraja([10, 7, 10, 8]);
        const otra = await empezar(u);
        expect(ultima(otra).files).toHaveLength(1);
    });

    test("si falla la respuesta del reparto, se devuelve la apuesta y la partida queda libre", async () => {
        const u = jugador(1000);
        conBaraja([10, 9, 10, 7]);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const inicio = interaccion(u, { reply: caido });
        await expect(blackjack.run(null, inicio)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(u)).toBe(1000);
        expect(partidasBJ[u]).toBeUndefined();
        expect(activeGames.reembolsarPendientes()).toBe(0);
        // La partida fallida no se puede jugar y se puede empezar otra.
        const vieja = await pulsar(u, "bj_stand");
        expect(vieja.update).not.toHaveBeenCalled();
        conBaraja([10, 8, 10, 7]);
        const otra = await empezar(u);
        expect(texto(ultima(otra))).toMatch(/Tus cartas/);
        expect(saldo(u)).toBe(900);
    });
});

describe("pulsaciones seguidas, otra persona y partidas caducadas", () => {
    test("doblar dos veces seguidas no cobra dos veces la apuesta extra", async () => {
        const u = jugador(1000);
        conBaraja([5, 6, 10, 6, 10, 10]);
        await empezar(u);
        const real = dibujoMesa.renderizarMesa;
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        jest.spyOn(dibujoMesa, "renderizarMesa").mockImplementationOnce(async (vista) => {
            marcar();
            await bloqueo;
            return real(vista);
        });
        const i1 = interaccion(u, { customId: "bj_double" });
        const i2 = interaccion(u, { customId: "bj_double" });
        const p1 = blackjack.handleButton(null, i1);
        const p2 = blackjack.handleButton(null, i2);
        await empezado;
        expect(i1.update).not.toHaveBeenCalled();
        expect(i2.update).not.toHaveBeenCalled();
        soltar();
        await Promise.all([p1, p2]);
        expect(i1.update).toHaveBeenCalledTimes(1);
        expect(i2.update).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(1200);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("dos cartas seguidas enseñan sus imágenes en orden y la vieja no pisa a la nueva", async () => {
        const u = jugador(1000);
        conBaraja([2, 3, 10, 8, 4, 5]);
        await empezar(u);
        const real = dibujoMesa.renderizarMesa;
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        jest.spyOn(dibujoMesa, "renderizarMesa").mockImplementationOnce(async (vista) => {
            marcar();
            await bloqueo;
            return real(vista);
        });
        const i1 = interaccion(u, { customId: "bj_hit" });
        const i2 = interaccion(u, { customId: "bj_hit" });
        const p1 = blackjack.handleButton(null, i1);
        const p2 = blackjack.handleButton(null, i2);
        await empezado;
        expect(i1.update).not.toHaveBeenCalled();
        expect(i2.update).not.toHaveBeenCalled();
        soltar();
        await Promise.all([p1, p2]);
        expect(i1.update).toHaveBeenCalledTimes(1);
        expect(i2.update).toHaveBeenCalledTimes(1);
        expect(texto(ultima(i1))).toMatch(/\(\*\*9\*\*\)/);
        expect(texto(ultima(i2))).toMatch(/\(\*\*14\*\*\)/);
        expect(i1.update.mock.invocationCallOrder[0]).toBeLessThan(i2.update.mock.invocationCallOrder[0]);
    });

    test("otra persona no puede tocar una partida ajena, aunque tenga la suya en curso", async () => {
        const a = jugador(1000);
        const b = jugador(1000);
        conBaraja([10, 9, 10, 6, 10]);
        await empezar(a);
        conBaraja([10, 7, 10, 8]);
        await empezar(b);
        const ajeno = interaccion(b, {
            customId: "bj_hit",
            message: { interaction: { user: { id: a } } },
        });
        await blackjack.handleButton(null, ajeno);
        expect(ajeno.reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringMatching(/Solo quien abrió/) }));
        expect(ajeno.update).not.toHaveBeenCalled();
        expect(saldo(b)).toBe(900);
        expect(partidasBJ[a]).toBeDefined();
        expect(partidasBJ[b]).toBeDefined();
        // A sigue jugando su partida con normalidad.
        const finA = await pulsar(a, "bj_stand");
        expect(texto(ultima(finA))).toMatch(/¡Ganaste!/);
    });

    test("el split que no encaja en los cuatro casos dice en la imagen qué ha pasado sin cambiar el título", async () => {
        const u = jugador(1000);
        conBaraja([8, 8, 10, 8, 10, 3]); // mano 1: 18 (empate) · mano 2: 11 (pierde) · crupier: 18
        await empezar(u);
        await pulsar(u, "bj_split");
        await pulsar(u, "bj_stand_split");
        let vista;
        jest.spyOn(dibujoMesa, "renderizarMesa").mockImplementationOnce(async (v) => {
            vista = v;
            return Buffer.from([0x89, 0x50, 0x4e, 0x47]);
        });
        const fin = await pulsar(u, "bj_stand_split");
        expect(texto(ultima(fin))).toMatch(/## 🃏 Blackjack - Split/);
        expect(vista.centro).toBe("Empate y derrota");
        expect(vista.tonoCentro).toBe("pierde");
        const svg = dibujoMesa.dibujarMesa(vista);
        expect(svg).toContain("EMPATE Y DERROTA");
        expect(svg).toContain('font-size="32"');
    });

    test("una partida caducada se liquida al limpiar y la recuperada tras reinicio devuelve lo apostado", async () => {
        const u = jugador(1000);
        let state;
        jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) => {
            state = realNuevaPartida({ ...o, baraja: [10, 9, 10, 6].map(c), rng: () => 0 });
            return state;
        });
        await empezar(u);
        state.ultimaAccion = Date.now() - activeGames.ABANDON_MS - 1000;
        blackjack.limpiarAbandonadas();
        expect(saldo(u)).toBe(900);
        expect(JSON.parse(filasCasino(u)[0].detalle)).toMatchObject({ tipo: "abandono" });
        const viejo = await pulsar(u, "bj_stand");
        expect(viejo.update).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);

        const v = jugador(1000);
        conBaraja([10, 9, 10, 7]);
        await empezar(v);
        delete partidasBJ[v];
        expect(activeGames.reembolsarPendientes()).toBe(1);
        expect(saldo(v)).toBe(1000);
        // Tras el reinicio, la partida recuperada no deja nada a medias y se puede jugar otra.
        conBaraja([10, 8, 10, 8]);
        const nueva = await empezar(v);
        expect(ultima(nueva).files).toHaveLength(1);
    });
});
