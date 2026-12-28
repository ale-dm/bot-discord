// Tragaperras dibujada (#1008): carretes con cada símbolo y cada premio, GIF de giro sin bandas, resultado,
// resumen de la serie y ayuda; y si falla la imagen, la subida o Discord, se cobra y paga igual una sola vez.
const fs = require("fs");
const path = require("path");
const { GifReader } = require("omggif");
const { Resvg } = require("@resvg/resvg-js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const activeGames = require("../src/systems/activeGames");
const tragaperras = require("../src/juegos/casino/tragaperras");
const juegos = require("../src/commands/juegos/juegos");
const dibujo = require("../src/juegos/casino/tragaperrasDibujo");
const imagen = require("../src/juegos/casino/tragaperrasImagen");
const respuesta = require("../src/juegos/casino/respuesta");
const { svgSimbolo } = require("../src/juegos/casino/tragaperrasSimbolosDibujo");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");
const { FLAG_V2 } = require("../src/paneles/v2");
const { titulo, texto, children, filas } = require("./helpers/v2");

const G = "g-tragaperras-dib";
const SIMBOLOS = ["🍒", "🍋", "🍊", "🍇", "🔔", "💎", "⭐", "7️⃣"];
const PESOS = [30, 25, 20, 15, 10, 5, 3, 2];
const ACUMULADO = PESOS.reduce((acc, p) => [...acc, (acc.at(-1) ?? 0) + p], []);
const PESO_TOTAL = ACUMULADO.at(-1);
const azarPara = (simbolo) => {
    const i = SIMBOLOS.indexOf(simbolo);
    return (ACUMULADO[i] - PESOS[i] / 2) / PESO_TOTAL;
};

let n = 0;
let randomSpy;
function jugador(efectivo = 1000) {
    const id = `tp-dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const saldo = (id) => dinero.efectivo(id);
const filasCasino = (id) => db.prepare("SELECT resultado, detalle FROM casino WHERE userId = ? AND juego = 'tragaperras'").all(id);

function forzarCarretes(a, b, c) {
    randomSpy.mockReturnValueOnce(azarPara(a)).mockReturnValueOnce(azarPara(b)).mockReturnValueOnce(azarPara(c));
}

function comando(userId, { apuesta = 100, editReply, deferReply, guildId = null } = {}) {
    return {
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId,
        options: { getInteger: (nombre) => (nombre === "apuesta" ? apuesta : null) },
        reply: jest.fn(async () => {}),
        deferReply: deferReply || jest.fn(async () => {}),
        editReply: editReply || editorFalso(),
    };
}

function boton(userId, customId, extra = {}) {
    const dueno = extra.dueno === undefined ? userId : extra.dueno;
    return {
        customId,
        guildId: null,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        values: extra.values || [],
        message: extra.sinDueno ? {} : { interaction: { user: { id: dueno } } },
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: extra.deferUpdate || jest.fn(async () => {}),
        editReply: extra.editReply || editorFalso(),
        deferReply: extra.deferReply || jest.fn(async () => {}),
    };
}

function botonPanel(userId, customId, extra = {}) {
    return {
        customId,
        guildId: G,
        guild: { id: G },
        user: { id: userId, username: userId, tag: `${userId}#0` },
        values: extra.values || [],
        message: { interaction: { user: { id: userId } } },
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: extra.deferUpdate || jest.fn(async () => {}),
        editReply: extra.editReply || editorFalso(),
        deferReply: extra.deferReply || jest.fn(async () => {}),
    };
}

const llamadas = (i) => i.editReply.mock.calls.map((c) => c[0]);
const tieneGif = (p) => Buffer.isBuffer(p.files?.[0]?.attachment) && p.files[0].attachment.slice(0, 6).toString() === "GIF89a";
const tienePng = (p) => Buffer.isBuffer(p.files?.[0]?.attachment) && p.files[0].attachment[0] === 0x89;
const galeria = (p) => children(p).find((c) => c.type === 12);
const galeriaUrl = (p) => galeria(p)?.items?.[0]?.media?.url;

function fotogramasGif(buf) {
    const lector = new GifReader(buf);
    const lienzo = new Uint8Array(lector.width * lector.height * 4);
    const fotos = [];
    for (let f = 0; f < lector.numFrames(); f++) {
        lector.decodeAndBlitFrameRGBA(f, lienzo);
        fotos.push(Uint8Array.from(lienzo));
    }
    return { ancho: lector.width, alto: lector.height, fotos };
}

function renderizarEscena(svg) {
    return new Resvg(svg, {
        fitTo: { mode: "width", value: 600 },
        font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: FUENTE },
    }).render().pixels;
}

function diferenciaPixeles(actual, esperado, ancho, caja = null) {
    let suma = 0;
    let malos = 0;
    let canales = 0;
    const x0 = caja ? caja.x : 0;
    const y0 = caja ? caja.y : 0;
    const x1 = caja ? caja.x + caja.w : ancho;
    const y1 = caja ? caja.y + caja.h : actual.length / 4 / ancho;
    for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
            const i = (y * ancho + x) * 4;
            for (let k = 0; k < 3; k++) {
                const d = Math.abs(actual[i + k] - esperado[i + k]);
                suma += d;
                if (d > 40) malos++;
                canales++;
            }
        }
    }
    return { media: suma / canales, malos };
}

// Edición falsa como Discord: recuerda el adjunto subido y devuelve el mensaje con su `{ id, filename }`, y
// rechaza una galería que referencia un adjunto sin conservarlo en `attachments`.
function editorFalso() {
    let adjunto = null;
    let secuencia = 0;
    const fn = jest.fn(async (payload) => {
        const nombre = payload.files?.[0]?.name;
        if (nombre) adjunto = { id: String(200000 + ++secuencia), filename: nombre };
        else {
            const url = galeriaUrl(payload);
            if (url?.startsWith("attachment://")) {
                const ref = (payload.attachments || [])[0];
                const esperado = url.slice("attachment://".length);
                if (!adjunto || !ref || ref.id !== adjunto.id || ref.filename !== esperado) {
                    throw new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND");
                }
            }
        }
        return {
            id: "m-editado",
            attachments: adjunto ? [{ id: adjunto.id, filename: adjunto.filename, name: adjunto.filename }] : [],
            components: [],
        };
    });
    fn.adjunto = () => adjunto;
    return fn;
}

function promesaDiferida() {
    let resolver;
    const promesa = new Promise((r) => (resolver = r));
    return { promesa, resolver };
}

async function jugar(i) {
    await tragaperras.run(null, i);
    return i;
}

async function esperarHasta(condicion) {
    for (let k = 0; k < 400 && !condicion(); k++) await new Promise((r) => setTimeout(r, 5));
}

let esperarGiroSpy;
beforeEach(() => {
    guildSettings.setManySettings(G, {
        "casino.global_cooldown_sec": 0,
        "casino.daily_limit": 0,
        "casino.max_bet": 100000,
        "casino.rtp_tragaperras": 100,
        "logros.enabled": false,
        "pase.activo": false,
    });
    db.prepare("DELETE FROM slots_jackpot").run();
    db.prepare("INSERT INTO slots_jackpot (id, cantidad) VALUES (1, 10000)").run();
    randomSpy = jest.spyOn(Math, "random");
    esperarGiroSpy = jest.spyOn(imagen, "esperarGiro").mockResolvedValue();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    db.prepare("DELETE FROM casino_partidas_activas").run();
});

describe("los carretes y sus premios dibujados", () => {
    test("cada uno de los ocho símbolos tiene su dibujo, distinto y sin emojis", () => {
        const dibujos = SIMBOLOS.map((s) => svgSimbolo(s));
        expect(new Set(dibujos).size).toBe(8);
        for (const svg of dibujos) {
            expect(svg).toMatch(/<(circle|path|ellipse|text|rect)/);
            expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
        }
    });

    test("cada premio tiene su aspecto: sin premio, doble que recupera, doble, triple y jackpot", () => {
        const casos = [
            { tipo: "perdida", carretes: ["🍒", "🍋", "🍊"], multi: "x0", neto: -500, etiqueta: "SIN PREMIO" },
            {
                tipo: "doble",
                carretes: ["🍒", "🍒", "🍋"],
                multi: "x1",
                neto: 0,
                etiqueta: "DOBLE CEREZA ×1",
                color: dibujo.COLOR_PREMIO.recupera,
            },
            {
                tipo: "doble",
                carretes: ["🍇", "🍇", "🍒"],
                multi: "x2",
                neto: 500,
                etiqueta: "DOBLE UVAS ×2",
                color: dibujo.COLOR_PREMIO.doble,
            },
            {
                tipo: "triple",
                carretes: ["🔔", "🔔", "🔔"],
                multi: "x8",
                neto: 3500,
                etiqueta: "TRIPLE CAMPANA ×8",
                color: dibujo.COLOR_PREMIO.triple,
            },
            {
                tipo: "jackpot",
                carretes: ["7️⃣", "7️⃣", "7️⃣"],
                multi: "JACKPOT",
                neto: 14350 - 500,
                etiqueta: "¡JACKPOT!",
                color: dibujo.COLOR_PREMIO.jackpot,
            },
        ];
        const svgs = casos.map((c) => {
            const svg = dibujo.dibujarEscena({
                estado: "resultado",
                bote: 14350,
                apuesta: 500,
                carretes: c.carretes,
                tipo: c.tipo,
                multiplicador: c.multi,
                neto: c.neto,
            });
            expect(svg).toContain("BOTE");
            expect(svg).toContain(">14.350</text>");
            expect(svg).toContain(`>${c.etiqueta}</text>`);
            expect(svg).toContain('font-size="36"');
            expect(svg).toContain(`apuesta 500 · ${c.neto >= 0 ? "+" : "-"}`);
            expect(svg).toContain(c.color || dibujo.COLOR_PREMIO[c.tipo]);
            expect(svg).not.toMatch(/<text[^>]*opacity=/);
            expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
            // El símbolo central va grande (se distingue en móvil) y los de al lado tenues.
            expect(svg).toContain("scale(1.25)");
            expect(svg).toContain('opacity="0.28"');
            return svg;
        });
        expect(new Set(svgs.map((s) => s)).size).toBe(casos.length);
    });

    test("el sprite principal se ve a plena opacidad y el texto del premio es grande", () => {
        const svg = dibujo.dibujarEscena({
            estado: "resultado",
            bote: 14350,
            apuesta: 500,
            carretes: ["🔔", "🔔", "🔔"],
            tipo: "triple",
            multiplicador: "x8",
            neto: 3500,
        });
        expect(svg).toContain('font-size="36"');
        expect(svg).toMatch(/fill="#e3bd68"[^>]*>TRIPLE CAMPANA/);
        expect((svg.match(/scale\(1\.25\)/g) || []).length).toBe(3);
        expect(svg).toContain("apuesta 500 · +3.500");
    });

    test("el GIF genérico de los carretes girando va en bucle, mide 600×360 y usa una paleta de fondo sin bandas", () => {
        const buf = fs.readFileSync(imagen.RUTA_GIF_GIRO);
        expect(buf.slice(0, 6).toString()).toBe("GIF89a");
        expect(buf.readUInt16LE(6)).toBe(600);
        expect(buf.readUInt16LE(8)).toBe(360);
        expect(buf.includes(Buffer.from("NETSCAPE2.0"))).toBe(true);
        expect(new GifReader(buf).loopCount()).toBe(0);
        expect(buf.length).toBeLessThan(1024 * 1024);
        const empacado = buf[10];
        expect(empacado & 0x80).toBeTruthy();
        expect(1 << ((empacado & 0x07) + 1)).toBeGreaterThanOrEqual(64);
        expect(dibujo.FOTOGRAMAS).toBeGreaterThanOrEqual(15);
        expect(dibujo.DURACION_GIRO_MS).toBeGreaterThanOrEqual(1200);
        expect(dibujo.DURACION_GIRO_MS).toBeLessThanOrEqual(2500);
        expect(dibujo.ESPERA_GIRO_MS).toBeGreaterThan(dibujo.DURACION_GIRO_MS);
        const plan = dibujo.planDeGiro();
        expect(plan).toHaveLength(dibujo.FOTOGRAMAS);
        expect(plan.every((f) => f.fase >= 0 && f.delay > 0)).toBe(true);
        expect(fs.readdirSync(imagen.DIR_GIFS).filter((f) => f.endsWith(".gif"))).toContain("girando.gif");
        const dockerignore = fs.readFileSync(path.resolve(__dirname, "../.dockerignore"), "utf8");
        expect(dockerignore.split(/\r?\n/).map((l) => l.trim())).not.toContain("assets");
    });

    test("la paleta del GIF reserva todos los colores de los dibujos y sus versiones tenues", () => {
        const buf = fs.readFileSync(imagen.RUTA_GIF_GIRO);
        const empacado = buf[10];
        const cuantos = 1 << ((empacado & 0x07) + 1);
        const paleta = new Set();
        for (let i = 0; i < cuantos; i++) {
            const o = 13 + i * 3;
            paleta.add(`${buf[o]},${buf[o + 1]},${buf[o + 2]}`);
        }
        const colores = dibujo.coloresPaletaSimbolos();
        expect(colores.length).toBeGreaterThan(30);
        for (const color of colores) expect(paleta.has(color.join(","))).toBe(true);
    });

    test("los fotogramas del GIF se parecen al PNG dibujado en el mismo instante", () => {
        const gif = new GifReader(fs.readFileSync(imagen.RUTA_GIF_GIRO));
        const lienzo = new Uint8Array(gif.width * gif.height * 4);
        for (let f = 0; f < gif.numFrames(); f++) {
            gif.decodeAndBlitFrameRGBA(f, lienzo);
            if (![0, 10, 21].includes(f)) continue;
            const svg = dibujo.dibujarEscena({ estado: "giro", fase: f });
            const esperado = new Resvg(svg, {
                fitTo: { mode: "width", value: gif.width },
                font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: FUENTE },
            }).render().pixels;
            let suma = 0;
            let canales = 0;
            let malos = 0;
            for (let i = 0; i < esperado.length; i += 4) {
                for (let k = 0; k < 3; k++) {
                    const d = Math.abs(esperado[i + k] - lienzo[i + k]);
                    suma += d;
                    if (d > 40) malos++;
                    canales++;
                }
            }
            expect(suma / canales).toBeLessThan(1.5);
            expect(malos / canales).toBeLessThan(0.001);
        }
    });

    test("el giro no enseña resultado, premio ni saldo y la cabecera no finge un bote", () => {
        const svg = dibujo.dibujarEscena({ estado: "giro", fase: 3 });
        expect(svg).toContain("GIRANDO");
        expect(svg).toContain(">TRAGAPERRAS</text>");
        expect(svg).not.toContain(">BOTE</text>");
        expect(svg).not.toMatch(/TRIPLE|DOBLE|JACKPOT|SIN PREMIO|apuesta|\+\d/);
        expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
    });

    test("la ayuda dibuja los ocho símbolos con su nombre y multiplicador", () => {
        const svg = dibujo.dibujarAyuda();
        for (const nombre of ["Cereza", "Limón", "Naranja", "Uvas", "Campana", "Diamante", "Estrella", "Siete"]) {
            expect(svg).toContain(`>${nombre}</text>`);
        }
        expect(svg).toContain("×50");
        expect(svg).toContain("JACKPOT");
        expect(svg).toContain('font-size="22"');
        expect(svg).toContain("Triple: valor completo · Doble: valor/3 (mín. ×1)");
        expect(svg).toContain("Tres 7: JACKPOT · 10% de cada apuesta al bote");
    });

    test("el resumen automático dibuja el neto y el estado de la serie", () => {
        const svg = dibujo.dibujarResumenSerie({
            tiradas: 10,
            hechas: 10,
            apuesta: 50,
            apostado: 500,
            ganado: 1450,
            neto: 950,
            aciertos: 4,
            mejor: 700,
            jackpot: false,
            parada: false,
            motivo: null,
            bote: 14350,
        });
        expect(svg).toContain("TIRADA AUTOMÁTICA");
        expect(svg).toContain("+950");
        expect(svg).toContain("10 de 10 tiradas");
        expect(svg).toContain("Bote: 14.350");
        expect(svg).not.toMatch(/<text[^>]*opacity=/);
    });
});

describe("un giro de principio a fin", () => {
    test("los carretes del GIF paran de uno en uno y el último fotograma coincide con el resultado real", async () => {
        const u = jugador(1000);
        forzarCarretes("💎", "💎", "💎");
        const i = await jugar(comando(u, { apuesta: 100 }));
        const giro = llamadas(i)[0];
        expect(tieneGif(giro)).toBe(true);
        const { ancho, alto, fotos } = fotogramasGif(giro.files[0].attachment);
        expect(ancho).toBe(600);
        expect(alto).toBe(360);
        expect(fotos).toHaveLength(26);

        const K = 600 / dibujo.ANCHO;
        const RX = dibujo.REELES.map((r) => Math.round(r.x * K));
        const RY = Math.round(dibujo.REEL_Y * K);
        const RW = Math.round(dibujo.REEL_ANCHO * K);
        const RH = Math.round(dibujo.REEL_ALTO * K);
        const final = fotos.at(-1);
        const cambiosEnCarrete = (foto, r) => {
            let distintos = 0;
            for (let y = RY; y < RY + RH; y++) {
                for (let x = RX[r]; x < RX[r] + RW; x++) {
                    const p = (y * ancho + x) * 4;
                    if (foto[p] !== final[p] || foto[p + 1] !== final[p + 1] || foto[p + 2] !== final[p + 2]) distintos++;
                }
            }
            return distintos;
        };
        // Carrete 1 para en el 13, el 2 en el 18 y el 3 en el 24; el 25 es ya todo el resultado.
        expect(cambiosEnCarrete(fotos[12], 0)).toBeGreaterThan(0);
        expect(cambiosEnCarrete(fotos[13], 0)).toBe(0);
        expect(cambiosEnCarrete(fotos[13], 1)).toBeGreaterThan(0);
        expect(cambiosEnCarrete(fotos[18], 0)).toBe(0);
        expect(cambiosEnCarrete(fotos[18], 1)).toBe(0);
        expect(cambiosEnCarrete(fotos[18], 2)).toBeGreaterThan(0);
        expect([0, 1, 2].map((r) => cambiosEnCarrete(fotos[24], r))).toEqual([0, 0, 0]);

        // El último fotograma es la escena del resultado (con el bote ya actualizado) y el del giro el bote de antes.
        const esperadoFinal = renderizarEscena(
            dibujo.dibujarEscena({
                estado: "resultado",
                carretes: ["💎", "💎", "💎"],
                tipo: "triple",
                multiplicador: "x15",
                apuesta: 100,
                neto: 1400,
                bote: 10010,
            }),
        );
        const difFinal = diferenciaPixeles(final, esperadoFinal, ancho);
        expect(difFinal.media).toBeLessThan(1.5);
        expect(difFinal.malos / (ancho * alto * 3)).toBeLessThan(0.001);
        const cabecera = { x: 0, y: 0, w: ancho, h: RY };
        const giroAntes = renderizarEscena(dibujo.dibujarEscena({ estado: "giro", fase: 2, bote: 10000 }));
        const giroDespues = renderizarEscena(dibujo.dibujarEscena({ estado: "giro", fase: 2, bote: 10010 }));
        expect(diferenciaPixeles(fotos[0], giroAntes, ancho, cabecera).media).toBeLessThan(1.5);
        expect(diferenciaPixeles(fotos[0], giroDespues, ancho, cabecera).media).toBeGreaterThan(1.5);

        // Esquinas de los carretes redondeadas también mientras giran (no se pinta la tarjeta fuera del redondeo).
        const esquina = (RY * ancho + RX[0]) * 4;
        const tarjeta = [253, 251, 245];
        const distanciaTarjeta =
            Math.abs(fotos[5][esquina] - tarjeta[0]) +
            Math.abs(fotos[5][esquina + 1] - tarjeta[1]) +
            Math.abs(fotos[5][esquina + 2] - tarjeta[2]);
        expect(distanciaTarjeta).toBeGreaterThan(100);
    });

    test("primero el GIF por tirada girando sin resultado y después el resultado editando solo texto y botones; cobra y paga una sola vez", async () => {
        const u = jugador(1000);
        forzarCarretes("🔔", "🔔", "🔔");
        const i = comando(u, { apuesta: 100 });
        await jugar(i);

        expect(i.deferReply).toHaveBeenCalled();
        expect(llamadas(i)).toHaveLength(2);
        const [giro, resultado] = llamadas(i);
        expect(esperarGiroSpy).toHaveBeenCalledWith(imagen.DURACION_GIF_MS);
        expect(giro.flags & FLAG_V2).toBe(FLAG_V2);
        expect(giro.attachments).toEqual([]);
        expect(giro.files[0].name).toBe("tragaperras.gif");
        expect(tieneGif(giro)).toBe(true);
        expect(galeria(giro).items[0].media.url).toBe("attachment://tragaperras.gif");
        expect(titulo(giro)).toBe("🎰 Tragaperras — Girando...");
        expect(texto(giro)).toMatch(/Tu apuesta:\*\* 100/);
        expect(texto(giro)).not.toMatch(/Saldo|Resultado|Jackpot|Bote|TRIPLE|SIN PREMIO|\+\d/);
        expect(filas(giro)).toHaveLength(0);

        const adjunto = i.editReply.adjunto();
        expect(adjunto.filename).toBe("tragaperras.gif");
        expect(resultado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(resultado.files).toBeUndefined();
        expect(resultado.attachments).toEqual([{ id: adjunto.id, filename: "tragaperras.gif" }]);
        expect(galeria(resultado).items[0].media.url).toBe("attachment://tragaperras.gif");
        expect(titulo(resultado)).toBe("🎊 ¡TRIPLE!");
        expect(texto(resultado)).toContain("+700 monedas");
        expect(texto(resultado)).toMatch(/Saldo:\*\* 1\.?700 monedas/);
        expect(filas(resultado).at(-1).components[0].custom_id).toBe("tragaperras_auto_100");
        expect(saldo(u)).toBe(1700);
        expect(filasCasino(u)).toHaveLength(1);
        expect(filasCasino(u)[0].resultado).toBe(700);
    });

    test("la animación gira con Math.random sin resultado: un doble recupera la apuesta", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍒", "🍋");
        const i = await jugar(comando(u, { apuesta: 100 }));
        const resultado = llamadas(i).at(-1);
        expect(titulo(resultado)).toBe("🔁 RECUPERAS APUESTA");
        expect(saldo(u)).toBe(1000);
        expect(filasCasino(u)[0].resultado).toBe(0);
    });

    test("con RTP configurado el último fotograma dibuja el neto ya ajustado, igual que el texto y el saldo", async () => {
        guildSettings.setManySettings(G, {
            "casino.global_cooldown_sec": 0,
            "casino.daily_limit": 0,
            "casino.max_bet": 100000,
            "casino.rtp_tragaperras": 50,
        });
        const u = jugador(1000);
        forzarCarretes("🔔", "🔔", "🔔");
        const i = await jugar(comando(u, { apuesta: 100, guildId: G }));
        const giro = llamadas(i)[0];
        const { ancho, fotos } = fotogramasGif(giro.files[0].attachment);
        const esperado = renderizarEscena(
            dibujo.dibujarEscena({
                estado: "resultado",
                carretes: ["🔔", "🔔", "🔔"],
                tipo: "triple",
                multiplicador: "x8",
                apuesta: 100,
                neto: 350,
                bote: 10010,
            }),
        );
        const dif = diferenciaPixeles(fotos.at(-1), esperado, ancho);
        expect(dif.media).toBeLessThan(1.5);
        expect(dif.malos / (ancho * 360 * 3)).toBeLessThan(0.001);
        const resultado = llamadas(i).at(-1);
        expect(texto(resultado)).toContain("+350 monedas");
        // El servidor G cobra el 5 % de impuesto sobre la ganancia neta (350 → 17): 1.000 - 100 + 450 - 17 = 1.333.
        expect(texto(resultado)).toMatch(/Saldo:\*\* 1\.?333 monedas/);
        expect(saldo(u)).toBe(1333);
    });
});

describe("fallos de imagen, subida y Discord", () => {
    test("si falla generar el GIF se sigue como antes: GIF genérico y PNG final", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        jest.spyOn(imagen, "generarGifGiro").mockResolvedValueOnce(null);
        const i = await jugar(comando(u, { apuesta: 100 }));
        expect(llamadas(i)).toHaveLength(2);
        const [giro, resultado] = llamadas(i);
        expect(giro.files[0].name).toBe("tragaperras.gif");
        expect(tieneGif(giro)).toBe(true);
        expect(resultado.files[0].name).toBe("tragaperras.png");
        expect(tienePng(resultado)).toBe(true);
        expect(titulo(resultado)).toBe("😢 SIN PREMIO");
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("si falta el GIF y falla el dibujo del resultado, se responde sin imagen y se cobra y paga una vez", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        jest.spyOn(imagen, "generarGifGiro").mockResolvedValueOnce(null);
        jest.spyOn(imagen, "leerGifGiro").mockReturnValueOnce(null);
        jest.spyOn(dibujo, "renderizarResultado").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const i = await jugar(comando(u, { apuesta: 100 }));
        expect(llamadas(i)).toHaveLength(2);
        for (const p of llamadas(i)) {
            expect(p.flags & FLAG_V2).toBe(FLAG_V2);
            expect(p.files).toBeUndefined();
            expect(p.attachments).toEqual([]);
        }
        expect(texto(llamadas(i)[0])).not.toMatch(/SIN PREMIO|Saldo/);
        expect(titulo(llamadas(i)[1])).toBe("😢 SIN PREMIO");
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("si falla la subida del GIF o del PNG, reintenta sin adjunto y no paga dos veces", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        const i = comando(u, { apuesta: 100 });
        i.editReply.mockImplementation(async (p) => {
            if (p.files) throw new Error("Discord no acepta el adjunto");
        });
        await jugar(i);
        const envios = llamadas(i);
        expect(envios).toHaveLength(4);
        expect(envios[0].files).toHaveLength(1);
        expect(envios[0].files[0].name).toBe("tragaperras.gif");
        expect(envios[1].files).toBeUndefined();
        expect(envios[1].attachments).toEqual([]);
        expect(envios[2].files).toHaveLength(1);
        expect(envios[2].files[0].name).toBe("tragaperras.png");
        expect(envios[3].files).toBeUndefined();
        expect(envios[3].attachments).toEqual([]);
        expect(titulo(envios[3])).toBe("😢 SIN PREMIO");
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("el respaldo sin imagen al editar limpia los adjuntos anteriores", async () => {
        for (const [metodo, payloadInicial] of [
            ["editReply", { content: "Sin imagen" }],
            ["update", { content: "Sin imagen" }],
        ]) {
            const llamada = jest.fn(async () => {});
            await respuesta.responderConImagen({ [metodo]: llamada }, metodo, { payload: payloadInicial });
            const payload = llamada.mock.calls[0][0];
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.content).toBeNull();
            expect(payload.embeds).toEqual([]);
            expect(payload.attachments).toEqual([]);
            expect(texto(payload)).toContain("Sin imagen");
        }
    });

    test("si Discord no responde ni al giro ni al resultado, se cobra y paga igual y una sola vez", async () => {
        const u = jugador(1000);
        forzarCarretes("💎", "💎", "💎");
        const i = comando(u, { apuesta: 100 });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));
        await jugar(i);
        expect(saldo(u)).toBe(2400);
        expect(filasCasino(u)).toHaveLength(1);
        expect(db.prepare("SELECT COUNT(*) AS n FROM casino_partidas_activas WHERE userId = ?").get(u).n).toBe(0);
    });

    test("al cambiar a otra pantalla desde el resultado no queda la imagen vieja", async () => {
        const juegos = require("../src/commands/juegos/juegos");
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        const i = boton(u, "casino_home");
        await juegos.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.attachments).toEqual([]);
        // La portada trae su cabecera nueva, no la imagen del resultado anterior.
        expect(payload.files.map((f) => f.name)).toEqual(["casino-portada.png"]);
    });
});

describe("tragaperras desde el panel del casino, Repetir y comando (#1057)", () => {
    test("el botón del panel conserva el GIF del resultado sin volver a subirlo", async () => {
        const u = jugador(1000);
        forzarCarretes("🔔", "🔔", "🔔");
        const i = botonPanel(u, "casino_play_tragaperras_100");
        await juegos.handleButton(null, i);
        const envios = llamadas(i);
        expect(envios).toHaveLength(2);
        const [giro, resultado] = envios;
        expect(tieneGif(giro)).toBe(true);
        expect(resultado.files).toBeUndefined();
        const adjunto = i.editReply.adjunto();
        expect(adjunto.filename).toBe("tragaperras.gif");
        expect(resultado.attachments).toEqual([{ id: adjunto.id, filename: "tragaperras.gif" }]);
        expect(galeriaUrl(resultado)).toBe("attachment://tragaperras.gif");
        expect(titulo(resultado)).toBe("🎊 ¡TRIPLE!");
        expect(texto(resultado)).toContain("+700 monedas");
        expect(saldo(u)).toBe(1665);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("Repetir conserva el GIF del resultado sin volver a subirlo", async () => {
        const u = jugador(1000);
        forzarCarretes("🔔", "🔔", "🔔");
        const i = botonPanel(u, "tragaperras_repetir_100");
        await tragaperras.handleButton(null, i);
        const envios = llamadas(i);
        expect(envios).toHaveLength(2);
        const [giro, resultado] = envios;
        expect(tieneGif(giro)).toBe(true);
        expect(resultado.files).toBeUndefined();
        const adjunto = i.editReply.adjunto();
        expect(resultado.attachments).toEqual([{ id: adjunto.id, filename: "tragaperras.gif" }]);
        expect(galeriaUrl(resultado)).toBe("attachment://tragaperras.gif");
        expect(titulo(resultado)).toBe("🎊 ¡TRIPLE!");
        expect(saldo(u)).toBe(1665);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("si falla la edición del texto con el adjunto, el PNG de respaldo sigue saliendo", async () => {
        const u = jugador(1000);
        forzarCarretes("🔔", "🔔", "🔔");
        const editor = editorFalso();
        const real = editor.getMockImplementation();
        const conFallo = jest.fn(async (payload) => {
            if (!payload.files) throw new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND");
            return real(payload);
        });
        const i = botonPanel(u, "casino_play_tragaperras_100", { editReply: conFallo });
        await juegos.handleButton(null, i);
        const envios = llamadas(i);
        expect(envios).toHaveLength(3);
        expect(tieneGif(envios[0])).toBe(true);
        expect(envios[1].files).toBeUndefined();
        expect(envios[1].attachments).toEqual([{ id: expect.any(String), filename: "tragaperras.gif" }]);
        expect(tienePng(envios[2])).toBe(true);
        expect(envios[2].files[0].name).toBe("tragaperras.png");
        expect(titulo(envios[2])).toBe("🎊 ¡TRIPLE!");
        expect(saldo(u)).toBe(1665);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("pulsar dos veces seguidas el botón del panel no cobra dos apuestas ni pisa el giro", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        jest.spyOn(imagen, "generarGifGiro").mockResolvedValue(Buffer.from("GIF89a"));
        const espera = promesaDiferida();
        esperarGiroSpy.mockReturnValueOnce(espera.promesa);
        const primero = botonPanel(u, "casino_play_tragaperras_100");
        const partida = juegos.handleButton(null, primero);
        await esperarHasta(() => primero.editReply.mock.calls.length > 0);
        const segundo = botonPanel(u, "casino_play_tragaperras_100");
        await juegos.handleButton(null, segundo);
        expect(segundo.reply).toHaveBeenCalledWith(
            expect.objectContaining({ content: expect.stringMatching(/Ya tienes una tragaperras en curso/) }),
        );
        expect(segundo.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        espera.resolver();
        await partida;
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("las demás pantallas del panel siguen sin arrastrar la imagen anterior", async () => {
        const u = jugador(1000);
        const i = botonPanel(u, "casino_pick_tragaperras");
        await juegos.handleButton(null, i);
        const payload = i.update.mock.calls[0][0];
        expect(payload.attachments).toEqual([]);
    });
});

describe("doble pulsación, otra persona, reinicio y respuesta rápida", () => {
    test("pulsar dos veces Repetir no cobra dos apuestas ni lanza dos giros", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        jest.spyOn(imagen, "generarGifGiro").mockResolvedValue(Buffer.from("GIF89a"));
        const espera = promesaDiferida();
        esperarGiroSpy.mockReturnValueOnce(espera.promesa);
        const primero = boton(u, "tragaperras_repetir_100");
        const partida = tragaperras.handleButton(null, primero);
        await esperarHasta(() => primero.editReply.mock.calls.length > 0);
        const segundo = boton(u, "tragaperras_repetir_100");
        await tragaperras.handleButton(null, segundo);
        expect(segundo.reply).toHaveBeenCalledWith(
            expect.objectContaining({ content: expect.stringMatching(/Ya estás girando una tragaperras/) }),
        );
        expect(segundo.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        espera.resolver();
        await partida;
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("pulsar dos veces el comando avisa al segundo sin cobrarle ni pisar el giro", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        jest.spyOn(imagen, "generarGifGiro").mockResolvedValue(Buffer.from("GIF89a"));
        const espera = promesaDiferida();
        esperarGiroSpy.mockReturnValueOnce(espera.promesa);
        const primera = comando(u, { apuesta: 100 });
        const partida = tragaperras.run(null, primera);
        await esperarHasta(() => primera.editReply.mock.calls.length > 0);
        const segunda = comando(u, { apuesta: 100 });
        await tragaperras.run(null, segunda);
        expect(segunda.reply).toHaveBeenCalledWith(
            expect.objectContaining({ content: expect.stringMatching(/Ya tienes una tragaperras en curso/) }),
        );
        expect(saldo(u)).toBe(900);
        espera.resolver();
        await partida;
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("otra persona no puede pulsar Repetir ni Parar en el mensaje ajeno", async () => {
        const u = jugador(1000);
        for (const id of ["tragaperras_repetir_100", "tragaperras_parar"]) {
            const i = boton(u, id, { dueno: "otro-usuario" });
            await tragaperras.handleButton(null, i);
            expect(i.reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringMatching(/Solo quien usó el comando/) }));
            expect(i.deferUpdate).not.toHaveBeenCalled();
        }
        expect(saldo(u)).toBe(1000);
        expect(filasCasino(u)).toHaveLength(0);
    });

    test("un reinicio a media animación no devuelve además lo apostado: ya está cobrado y pagado", async () => {
        const u = jugador(1000);
        forzarCarretes("💎", "💎", "💎");
        const espera = promesaDiferida();
        esperarGiroSpy.mockReturnValueOnce(espera.promesa);
        const i = comando(u, { apuesta: 100 });
        const partida = tragaperras.run(null, i);
        await esperarHasta(() => i.editReply.mock.calls.length > 0);
        const pendiente = () => db.prepare("SELECT apuesta FROM casino_partidas_activas WHERE userId = ? AND juego = 'tragaperras'").get(u);
        expect(pendiente()).toBeUndefined();
        expect(saldo(u)).toBe(2400);
        expect(activeGames.reembolsarPendientes()).toBe(0);
        expect(saldo(u)).toBe(2400);
        espera.resolver();
        await partida;
        expect(filasCasino(u)).toHaveLength(1);
        expect(saldo(u)).toBe(2400);
    });

    test("se difiere la respuesta antes de generar el GIF y de esperar al giro (dentro de los 3 s de Discord)", async () => {
        const u = jugador(1000);
        forzarCarretes("🍒", "🍋", "🍊");
        const generar = jest.spyOn(imagen, "generarGifGiro");
        const i = comando(u, { apuesta: 100 });
        await jugar(i);
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(2);
        const orden = (fn, n = 0) => fn.mock.invocationCallOrder[n];
        expect(orden(i.deferReply)).toBeLessThan(orden(generar));
        expect(orden(generar)).toBeLessThan(orden(i.editReply));
        expect(orden(i.editReply)).toBeLessThan(orden(esperarGiroSpy));
        expect(titulo(i.editReply.mock.calls[0][0])).toBe("🎰 Tragaperras — Girando...");
    });

    test("la tirada automática usa una imagen por cada edición de siempre y se puede parar", async () => {
        const { PAUSA_AUTO_MS } = require("../src/systems/casino/tragaperras");
        const u = jugador(5000);
        let k = 0;
        const valores = [0.01, 0.5, 0.99];
        randomSpy.mockImplementation(() => valores[k++ % valores.length]); // sin premio y sin jackpot
        const pendientes = [];
        const realSetTimeout = global.setTimeout;
        jest.spyOn(global, "setTimeout").mockImplementation((fn, ms, ...args) => {
            if (ms === PAUSA_AUTO_MS) {
                pendientes.push(fn);
                return 0;
            }
            return realSetTimeout(fn, ms, ...args);
        });
        const i = boton(u, "tragaperras_auto_50", { values: ["10"] });
        const serie = tragaperras.handleButton(null, i);
        await esperarHasta(() => pendientes.length > 0);
        // Se dejan pasar tres tiradas para que salga una edición de progreso con su GIF.
        for (let n = 0; n < 2; n++) {
            pendientes.shift()();
            await new Promise((r) => setImmediate(r));
            await esperarHasta(() => pendientes.length > 0);
        }
        const parar = boton(u, "tragaperras_parar");
        await tragaperras.handleButton(null, parar);
        expect(parar.deferUpdate).toHaveBeenCalled();
        while (pendientes.length) {
            pendientes.shift()();
            await new Promise((r) => setImmediate(r));
        }
        await serie;
        const envios = llamadas(i);
        expect(envios.length).toBe(2); // una edición de progreso y el resumen
        expect(envios.every((p) => (p.files || []).length <= 1)).toBe(true);
        expect(envios[0].files[0].name).toBe("tragaperras.gif");
        expect(envios.at(-1).files[0].name).toBe("resumen.png");
        expect(filasCasino(u).length).toBeLessThan(10);
    });
});
