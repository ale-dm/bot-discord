// #1045: un doble clic en un botón de jugar del casino (rasca, PPT de una mano) no cobra ni juega dos partidas.
// #1048: en PPT al mejor de 3, un botón de una mano ya jugada no juega la siguiente; los mensajes antiguos siguen valiendo.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const juegos = require("../src/commands/juegos/juegos");
const rascaDibujo = require("../src/juegos/casino/rascaDibujo");
const pptDibujo = require("../src/juegos/casino/pptDibujo");
const pptSerieJuego = require("../src/juegos/casino/pptSerie");
const pptSerieSistema = require("../src/systems/casino/pptSerie");
const { titulo: tituloV2, texto: textoV2, ids: idsV2 } = require("./helpers/v2");

let n = 0;
function jugador(efectivo = 1000) {
    const id = `dobleclic-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const saldo = (id) => dinero.efectivo(id);
const filasCasino = (id, juego) => db.prepare("SELECT resultado FROM casino WHERE userId = ? AND juego = ? ORDER BY id").all(id, juego);

function boton(userId, customId, extra = {}) {
    return {
        customId,
        guildId: null,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        message: { interaction: { user: { id: userId } } },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        ...extra,
    };
}

// Deja la primera llamada a renderizarEscena parada hasta soltar(), como si el dibujo tardara.
function bloquearDibujo(modulo) {
    const real = modulo.renderizarEscena;
    let soltar;
    let marcar;
    const bloqueo = new Promise((resolve) => {
        soltar = resolve;
    });
    const empezado = new Promise((resolve) => {
        marcar = resolve;
    });
    jest.spyOn(modulo, "renderizarEscena").mockImplementationOnce(async (vista) => {
        marcar();
        await bloqueo;
        return real(vista);
    });
    return { soltar, empezado };
}

// El Duende elige (0.1 → piedra, 0.4 → papel, 0.7 → tijera).
function duendeSaca(...valores) {
    const azar = jest.spyOn(Math, "random");
    for (const v of valores) azar.mockReturnValueOnce(v);
    return azar;
}

afterEach(() => {
    jest.restoreAllMocks();
    pptSerieSistema.limpiarAbandonadas(Date.now() + activeGames.ABANDON_MS + 1000);
});

describe("#1045: un doble clic no juega ni cobra dos partidas", () => {
    test("rasca: la segunda pulsación mientras la primera está en curso no cobra", async () => {
        const u = jugador(1000);
        jest.spyOn(Math, "random").mockReturnValue(0.1); // sin premio
        const { soltar, empezado } = bloquearDibujo(rascaDibujo);
        const i1 = boton(u, "casino_play_rasca_100");
        const i2 = boton(u, "casino_play_rasca_100");
        const p1 = juegos.handleButton(null, i1);
        const p2 = juegos.handleButton(null, i2);
        await empezado;
        soltar();
        await Promise.all([p1, p2]);

        expect(i1.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i1.editReply).toHaveBeenCalledTimes(1);
        expect(textoV2(i1.editReply.mock.calls[0][0])).toMatch(/Sin premio/);
        expect(i2.reply.mock.calls[0][0]).toMatchObject({ flags: MessageFlags.Ephemeral });
        expect(i2.reply.mock.calls[0][0].content).toMatch(/en curso/);
        expect(i2.update).not.toHaveBeenCalled();
        expect(i2.editReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "rasca")).toHaveLength(1);

        // Jugar de nuevo después de ver el resultado sigue funcionando.
        const i3 = boton(u, "casino_play_rasca_100");
        await juegos.handleButton(null, i3);
        expect(i3.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i3.editReply).toHaveBeenCalledTimes(1);
        expect(saldo(u)).toBe(800);
        expect(filasCasino(u, "rasca")).toHaveLength(2);
    });

    test("PPT de una mano: la segunda pulsación mientras la primera está en curso no cobra", async () => {
        const u = jugador(1000);
        jest.spyOn(Math, "random").mockReturnValue(0.4); // el Duende saca papel: pierde piedra
        const { soltar, empezado } = bloquearDibujo(pptDibujo);
        const i1 = boton(u, "casino_play_ppt_100_piedra");
        const i2 = boton(u, "casino_play_ppt_100_piedra");
        const p1 = juegos.handleButton(null, i1);
        const p2 = juegos.handleButton(null, i2);
        await empezado;
        soltar();
        await Promise.all([p1, p2]);

        expect(i1.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i1.editReply).toHaveBeenCalledTimes(1);
        expect(tituloV2(i1.editReply.mock.calls[0][0])).toBe("💀 Perdiste");
        expect(i2.reply.mock.calls[0][0]).toMatchObject({ flags: MessageFlags.Ephemeral });
        expect(i2.reply.mock.calls[0][0].content).toMatch(/en curso/);
        expect(i2.update).not.toHaveBeenCalled();
        expect(i2.editReply).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "ppt")).toHaveLength(1);

        // Repetir después del resultado vuelve a jugar.
        const i3 = boton(u, "casino_play_ppt_100_piedra");
        await juegos.handleButton(null, i3);
        expect(i3.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i3.editReply).toHaveBeenCalledTimes(1);
        expect(saldo(u)).toBe(800);
        expect(filasCasino(u, "ppt")).toHaveLength(2);
    });

    test("si falla Discord, el turno se suelta y se puede volver a jugar", async () => {
        const u = jugador(1000);
        jest.spyOn(Math, "random").mockReturnValue(0.1);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const i1 = boton(u, "casino_play_rasca_100", { editReply: caido });
        await expect(juegos.handleButton(null, i1)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "rasca")).toHaveLength(1);

        const i2 = boton(u, "casino_play_rasca_100");
        await juegos.handleButton(null, i2);
        expect(i2.editReply).toHaveBeenCalledTimes(1);
        expect(saldo(u)).toBe(800);
        expect(filasCasino(u, "rasca")).toHaveLength(2);
    });

    test("otra persona no puede jugar la partida de quien pulsó", async () => {
        const a = jugador(1000);
        const b = jugador(1000);
        const ajeno = boton(b, "casino_play_rasca_100", {
            message: { interaction: { user: { id: a } } },
        });
        await juegos.handleButton(null, ajeno);
        expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
        expect(ajeno.editReply).not.toHaveBeenCalled();
        expect(saldo(a)).toBe(1000);
        expect(saldo(b)).toBe(1000);
        expect(filasCasino(a, "rasca")).toEqual([]);
    });
});

describe("#1048: PPT al mejor de 3 no juega dos manos con un doble clic", () => {
    const botonSerie = (userId, customId, { dueno = userId } = {}) => ({
        customId,
        guildId: null,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        message: { interaction: { user: { id: dueno } } },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    });

    test("en 1–0, pulsar dos veces la misma mano solo la juega una vez y no cierra la serie", async () => {
        const u = jugador(1000);
        duendeSaca(0.7, 0.4, 0.4); // mano 1 gana (1–0), mano 2 pierde (1–1), mano 3 perdería
        const ini = botonSerie(u, "casino_ppt3_ini_100_piedra");
        await pptSerieJuego.handleButton(null, ini);
        expect(saldo(u)).toBe(900);
        const idMano2 = idsV2(ini.update.mock.calls[0][0]).find((id) => id.endsWith("_piedra"));

        const { soltar, empezado } = bloquearDibujo(pptDibujo);
        const s1 = botonSerie(u, idMano2);
        const s2 = botonSerie(u, idMano2);
        const p1 = pptSerieJuego.handleButton(null, s1);
        const p2 = pptSerieJuego.handleButton(null, s2);
        await empezado;
        soltar();
        await Promise.all([p1, p2]);

        // Solo se jugó la mano 2: la serie sigue viva 1–1 y el botón repetido no toca el mensaje nuevo.
        expect(pptSerieSistema.de(u)).not.toBeNull();
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);
        expect(pptSerieSistema.marcador(pptSerieSistema.de(u))).toEqual({ ganadas: 1, perdidas: 1 });
        expect(saldo(u)).toBe(900);
        expect(filasCasino(u, "ppt")).toEqual([]);
        expect(s1.update).toHaveBeenCalledTimes(1);
        expect(tituloV2(s1.update.mock.calls[0][0])).toMatch(/mano 3/);
        expect(s2.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(s2.update).not.toHaveBeenCalled();

        // Un botón de la mano ya jugada tampoco juega otra.
        const viejo = botonSerie(u, idMano2);
        await pptSerieJuego.handleButton(null, viejo);
        expect(viejo.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(viejo.update).not.toHaveBeenCalled();
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);

        // Y la serie se puede terminar con el botón de la mano buena.
        const idMano3 = idsV2(s1.update.mock.calls[0][0]).find((id) => id.endsWith("_piedra"));
        const fin = botonSerie(u, idMano3);
        await pptSerieJuego.handleButton(null, fin);
        expect(tituloV2(fin.update.mock.calls[0][0])).toBe("💀 Perdiste la serie");
        expect(pptSerieSistema.de(u)).toBeNull();
        expect(filasCasino(u, "ppt").map((f) => f.resultado)).toEqual([-100]);
    });

    test("los mensajes antiguos (sin número de mano) no dejan la serie bloqueada", async () => {
        const u = jugador(1000);
        duendeSaca(0.7, 0.7); // gana las dos manos con piedra
        await pptSerieJuego.handleButton(null, botonSerie(u, "casino_ppt3_ini_100_piedra"));
        const viejo = botonSerie(u, "casino_ppt3_sig_piedra");
        await pptSerieJuego.handleButton(null, viejo);
        expect(tituloV2(viejo.update.mock.calls[0][0])).toBe("🎉 ¡Ganaste la serie!");
        expect(saldo(u)).toBe(1100);
        expect(pptSerieSistema.de(u)).toBeNull();
    });
});
