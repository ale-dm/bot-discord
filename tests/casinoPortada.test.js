// 🎰 Portada y pantallas nuevas del casino (#1010): portada limpia con cabecera, 📊 con todo lo que se quita, colores
// por juego, límites de V2 con todos los avisos, frases fijas del Duende solo en premios/pérdidas grandes y que los
// botones de antes sigan funcionando. Sin Discord ni imágenes de verdad en la red.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const autoexclusion = require("../src/systems/casinoAutoexclusion");
const juegos = require("../src/commands/juegos/juegos");
const casino = require("../src/paneles/casino");
const { COLORES_JUEGO } = require("../src/paneles/casinoComun");
const portadaDibujo = require("../src/juegos/casino/portadaDibujo");
const frases = require("../src/juegos/casino/frases");
const ruletaVista = require("../src/juegos/casino/ruletaVista");
const tragaperrasVista = require("../src/juegos/casino/tragaperrasVista");
const adivinarVista = require("../src/juegos/casino/adivinarVista");
const { responderPortada } = require("../src/juegos/casino/respuesta");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, ids, json } = require("./helpers/v2");

let n = 0;
const nuevoUsuario = (efectivo = 5000) => {
    const id = `portada-1010-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const contenedorDe = (payload) => json(payload).components[0];

const SABADO = Date.UTC(2026, 9, 17, 10);
afterEach(() => jest.restoreAllMocks());

describe("la portada queda limpia y todo sigue accesible desde 📊", () => {
    test("cabecera, saldo, una sección por juego con su Jugar y las pestañas al final", async () => {
        jest.spyOn(Date, "now").mockReturnValue(SABADO);
        const u = nuevoUsuario();
        const payload = await casino.buildHome(u, "g-portada-1010");
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.files.map((f) => f.name)).toEqual(["casino-portada.png"]);
        expect(payload.files[0].attachment.slice(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
        expect(contenedorDe(payload).accent_color).toBe(0x8e44ad);
        const hijos = contenedorDe(payload).components;
        expect(hijos[0].type).toBe(12); // la cabecera
        expect(texto(payload)).toContain("en efectivo");
        expect(texto(payload)).not.toMatch(/Tus estadísticas|Últimas jugadas|Juego favorito/);
        const secciones = hijos.filter((c) => c.type === 9);
        expect(secciones.map((s) => s.components[0].content.split("\n")[0])).toEqual([
            "**🎰 Tragaperras**",
            "**🃏 Blackjack**",
            "**🎡 Ruleta**",
            "**🔮 Adivinar**",
            "**✂️ Piedra, papel o tijera**",
            "**🎟️ Rasca y gana**",
        ]);
        expect(secciones.map((s) => s.accessory.label)).toEqual(Array(6).fill("Jugar"));
        expect(secciones.map((s) => s.accessory.style)).toEqual(Array(6).fill(3)); // Success
        // Las pestañas, en la última fila.
        const filas = hijos.filter((c) => c.type === 1);
        expect(filas.at(-1).components.map((b) => b.custom_id)).toEqual([
            "juegos_casino",
            "juegos_salas",
            "juegos_apuestas_laliga",
            "juegos_retos",
            "juegos_jugadas",
        ]);
        expect(ids(payload)).toEqual(expect.arrayContaining(["casino_stats"]));
    });

    test("la portada avisa del fin de semana y de la autoexclusión, y cabe en los límites de V2", async () => {
        jest.spyOn(Date, "now").mockReturnValue(SABADO);
        const g = "g-portada-avisos-1010";
        guildSettings.setSetting(g, "eventos.casino_activo", 1);
        guildSettings.setSetting(g, "eventos.casino_pct", 150);
        const u = nuevoUsuario();
        autoexclusion.activar(u, "semana");
        const payload = await casino.buildHome(u, g);
        expect(texto(payload)).toMatch(/Fin de semana del casino/);
        expect(texto(payload)).toMatch(/autoexcluido del casino/);
        const cuenta = contarLimites(payload);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        db.prepare("DELETE FROM casino_autoexclusion WHERE userId = ?").run(u);
    });

    test("lo que ya no está en la portada se abre desde 📊: stats, historial, ranking, jackpots y autoexclusión", async () => {
        const u = nuevoUsuario();
        const stats = casino.buildStats(u, "Ana");
        expect(ids(stats)).toEqual(expect.arrayContaining(["casino_historial", "casino_ranking", "casino_jackpots", "casino_autoex"]));
        const i = {
            customId: "casino_stats",
            guildId: "g-1010",
            guild: { id: "g-1010" },
            user: { id: u, username: "Ana", tag: "Ana" },
            message: { interaction: { user: { id: u } } },
            reply: jest.fn(async () => {}),
            update: jest.fn(async () => {}),
        };
        await juegos.handleButton(null, i);
        const abierto = i.update.mock.calls[0][0];
        expect(abierto.flags & FLAG_V2).toBe(FLAG_V2);
        expect(titulo(abierto)).toBe("📊 Estadísticas de Ana");
        for (const id of ["casino_historial", "casino_ranking", "casino_jackpots", "casino_autoex"]) {
            const boton = { ...i, customId: id, update: jest.fn(async () => {}), reply: jest.fn(async () => {}) };
            await juegos.handleButton(null, boton);
            expect(boton.update).toHaveBeenCalledTimes(1);
            expect(boton.update.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);
        }
    });

    test("sin datos, historial, ranking y jackpots salen en V2 sin errores", () => {
        const u = nuevoUsuario();
        db.prepare("DELETE FROM casino").run();
        const pantallas = [casino.buildStats(u, "Nadie"), casino.buildHistorial(u), casino.buildRanking(), casino.buildJackpots()];
        for (const p of pantallas) {
            expect(p.flags & FLAG_V2).toBe(FLAG_V2);
            expect(contarLimites(p).componentes).toBeLessThanOrEqual(40);
        }
        expect(texto(casino.buildHistorial(u))).toContain("Sin partidas todavía");
        expect(texto(casino.buildRanking())).toContain("No hay suficientes datos");
        expect(texto(casino.buildJackpots())).toContain("Todavía nadie ha ganado el jackpot");
    });

    test("con nombres largos, ranking y stats siguen dentro de los límites de V2", () => {
        const u = nuevoUsuario();
        const largo = "Equipo ".repeat(25);
        const usuario = db.prepare("INSERT OR IGNORE INTO usuarios (id, nombre) VALUES (?, ?)");
        const partida = db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', '2026-10-01T10:00:00.000Z', 10, ?, '{}')",
        );
        for (let i = 0; i < 10; i++) {
            const id = `largo-1010-${i}`;
            usuario.run(id, `${largo} ${i}`);
            for (let j = 0; j < 5; j++) partida.run(id, 1000 - i);
        }
        usuario.run(u, `${largo} yo`);
        for (let j = 0; j < 5; j++) partida.run(u, 500);
        for (const p of [casino.buildRanking(u), casino.buildHistorial(u), casino.buildStats(u, `${largo} yo`)]) {
            const cuenta = contarLimites(p);
            expect(cuenta.componentes).toBeLessThanOrEqual(40);
            expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
            expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        }
    });
});

describe("cabecera: si falla el dibujo o la subida, la portada sigue saliendo", () => {
    test("si no se puede dibujar, sale sin galería ni ficheros", async () => {
        const u = nuevoUsuario();
        jest.spyOn(portadaDibujo, "renderizarPortada").mockRejectedValueOnce(new Error("sin resvg"));
        const payload = await casino.buildHome(u, "g-portada-1010");
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.files).toBeUndefined();
        expect(contenedorDe(payload).components.some((c) => c.type === 12)).toBe(false);
        expect(ids(payload)).toContain("casino_stats");
        expect(texto(payload)).toContain("en efectivo");
    });

    test("si Discord rechaza la subida, responderPortada reintenta sin la cabecera", async () => {
        const u = nuevoUsuario();
        const llamadas = [];
        const i = {
            reply: jest.fn(async (payload) => {
                llamadas.push(payload);
                if (payload.files) throw new Error("Invalid Form Body");
                return { resource: { message: { id: "msg-sin-cabecera" } } };
            }),
        };
        const respuesta = await responderPortada(i, "reply", {
            userId: u,
            guildId: "g-portada-1010",
            extra: { flags: MessageFlags.Ephemeral, withResponse: true },
        });
        expect(llamadas).toHaveLength(2);
        expect(llamadas[0].files).toBeDefined();
        expect(llamadas[1].files).toBeUndefined();
        expect(llamadas[1].flags & FLAG_V2).toBe(FLAG_V2);
        expect(llamadas[1].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(respuesta).toEqual({ resource: { message: { id: "msg-sin-cabecera" } } });
    });
});

describe("un color por juego y los botones de antes", () => {
    test("el selector de cada juego usa el color de su escena", () => {
        const u = nuevoUsuario();
        const colores = {};
        for (const juego of ["tragaperras", "blackjack", "ruleta", "adivinar", "ppt", "rasca"]) {
            const p = casino.buildPickApuesta(u, juego);
            colores[juego] = contenedorDe(p).accent_color;
            expect(colores[juego]).toBe(COLORES_JUEGO[juego]);
            expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        }
        expect(new Set(Object.values(colores)).size).toBe(6);
        expect(contenedorDe(casino.buildPickRuleta(u)).accent_color).toBe(COLORES_JUEGO.ruleta);
        expect(contenedorDe(casino.buildPickMontoRuleta(u, "color", "rojo")).accent_color).toBe(COLORES_JUEGO.ruleta);
        expect(contenedorDe(casino.buildPickJugadaPpt(u, 100)).accent_color).toBe(COLORES_JUEGO.ppt);
    });

    test.each([
        "casino_tragaperras",
        "casino_blackjack",
        "casino_adivinar",
        "casino_rasca",
        "casino_ruleta",
        "casino_ranking",
        "casino_historial",
        "casino_stats",
        "casino_autoex",
        "casino_jackpots",
        "casino_refresh",
    ])("el botón antiguo %s sigue llevando a su pantalla en V2", async (customId) => {
        const u = nuevoUsuario();
        const i = {
            customId,
            guildId: "g-1010",
            guild: { id: "g-1010" },
            user: { id: u, username: "Ana", tag: "Ana" },
            message: { interaction: { user: { id: u } } },
            update: jest.fn(async () => {}),
            reply: jest.fn(async () => {}),
        };
        await juegos.handleButton(null, i);
        expect(i.update).toHaveBeenCalledTimes(1);
        expect(i.update.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);
    });
});

describe("frases fijas del Duende solo en premios o pérdidas grandes", () => {
    test("el umbral es un jackpot, o 1.000 monedas o más de diferencia neta", () => {
        expect(frases.esGrande(999)).toBe(false);
        expect(frases.esGrande(-999)).toBe(false);
        expect(frases.esGrande(1000)).toBe(true);
        expect(frases.esGrande(-1000)).toBe(true);
        expect(frases.esGrande(1, { jackpot: true })).toBe(true);
        expect(frases.fraseDuende({ juego: "ruleta", neto: 999 })).toBeNull();
        expect(frases.FRASES.premio).toContain(frases.fraseDuende({ juego: "ruleta", neto: 1000 }));
        expect(frases.FRASES.perdida).toContain(frases.fraseDuende({ juego: "ruleta", neto: -1000 }));
        expect(frases.lineaFrase({ juego: "ruleta", neto: 1000 })).toContain("**El Duende:**");
    });

    test("salen al acabar, no mientras se juega, y no adelantan el resultado", () => {
        const giro = ruletaVista.payloadGiro(1000, "color negro").embeds[0].data.description;
        expect(giro).not.toContain("El Duende");
        expect(tragaperrasVista.payloadGiro(1000).embeds[0].data.description).not.toContain("El Duende");
        expect(adivinarVista.embedRonda2({ acumulado: 1000 }, { valor: 5, palo: "♥" }).data.description).not.toContain("El Duende");

        const ruletaChica = ruletaVista.embedResultado(17, {
            apuesta: 100,
            apDescCorta: "color negro",
            gananciaNet: 100,
            saldoAntes: 1000,
            saldoDespues: 1100,
        }).data.description;
        expect(ruletaChica).not.toContain("El Duende");
        const ruletaGrande = ruletaVista.embedResultado(17, {
            apuesta: 1000,
            apDescCorta: "color negro",
            gananciaNet: 1000,
            saldoAntes: 5000,
            saldoDespues: 6000,
        }).data.description;
        expect(ruletaGrande).toContain("**El Duende:**");
    });

    test("también sale en tragaperras (jackpot) y en adivinar (pérdida grande)", () => {
        const jackpot = tragaperrasVista.crearEmbedResultado(
            ["7️⃣", "7️⃣", "7️⃣"],
            { tipo: "jackpot", ganancia: 2000, multiplicador: "JACKPOT", mensaje: "¡JACKPOT!" },
            100,
            2000,
            "Ana",
            3000,
        ).data.description;
        expect(jackpot).toContain("**El Duende:**");
        const perdida = adivinarVista.embedPerdida({ valor: 5, palo: "♥" }, 1000).data.description;
        expect(perdida).toContain("**El Duende:**");
        const pequena = adivinarVista.embedPerdida({ valor: 5, palo: "♥" }, 100).data.description;
        expect(pequena).not.toContain("**El Duende:**");
    });
});
