// #1061: en PPT al mejor de 3, un botón antiguo sin número de mano (casino_ppt3_sig_{jugada}) juega una sola mano aunque
// se pulse dos veces, no toca una serie de otro mensaje y sigue valiendo la primera vez en una serie a medias de antes.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const pptDibujo = require("../src/juegos/casino/pptDibujo");
const pptSerieJuego = require("../src/juegos/casino/pptSerie");
const pptSerieSistema = require("../src/systems/casino/pptSerie");
const { titulo: tituloV2, texto: textoV2, ids: idsV2 } = require("./helpers/v2");

let n = 0;
const jugador = (efectivo = 1000) => {
    const id = `ppt3-antiguo-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const saldo = (id) => dinero.efectivo(id);
const filasPpt = (id) => db.prepare("SELECT resultado FROM casino WHERE userId = ? AND juego = 'ppt' ORDER BY id").all(id);

// El Duende elige (0.1 → piedra, 0.4 → papel, 0.7 → tijera).
const duendeSaca = (...vals) => {
    const azar = jest.spyOn(Math, "random");
    for (const v of vals) azar.mockReturnValueOnce(v);
    return azar;
};

const boton = (userId, customId, { dueno = userId, messageId = null } = {}) => ({
    customId,
    guildId: null,
    user: { id: userId, username: userId, tag: `${userId}#0` },
    message: { id: messageId, interaction: { user: { id: dueno } } },
    update: jest.fn(async () => {}),
    reply: jest.fn(async () => {}),
});
const pulsar = async (i) => {
    await pptSerieJuego.handleButton(null, i);
    return i;
};
const ultimoUpdate = (i) => i.update.mock.calls.at(-1)[0];

function bloquearDibujo() {
    const real = pptDibujo.renderizarEscena;
    let soltar;
    let marcar;
    const bloqueo = new Promise((resolve) => {
        soltar = resolve;
    });
    const empezado = new Promise((resolve) => {
        marcar = resolve;
    });
    jest.spyOn(pptDibujo, "renderizarEscena").mockImplementationOnce(async (vista) => {
        marcar();
        await bloqueo;
        return real(vista);
    });
    return { soltar, empezado };
}

afterEach(() => {
    jest.restoreAllMocks();
    pptSerieSistema.limpiarAbandonadas(Date.now() + activeGames.ABANDON_MS + 1000);
});

describe("#1061: botones antiguos de PPT al mejor de 3", () => {
    test("dos pulsaciones seguidas del botón antiguo juegan una sola mano y la serie se termina con los botones nuevos", async () => {
        const u = jugador();
        duendeSaca(0.7, 0.4, 0.7); // mano 1 gana, mano 2 pierde (1–1), mano 3 gana
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-serie" }));
        expect(pptSerieSistema.de(u).manos).toHaveLength(1);

        const { soltar, empezado } = bloquearDibujo();
        const s1 = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        const s2 = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        const p1 = pptSerieJuego.handleButton(null, s1);
        const p2 = pptSerieJuego.handleButton(null, s2);
        await empezado;
        soltar();
        await Promise.all([p1, p2]);

        // Solo se jugó la mano 2: la serie sigue viva 1–1 y la segunda pulsación avisa en privado.
        expect(pptSerieSistema.de(u)).not.toBeNull();
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);
        expect(pptSerieSistema.marcador(pptSerieSistema.de(u))).toEqual({ ganadas: 1, perdidas: 1 });
        expect(saldo(u)).toBe(900);
        expect(filasPpt(u)).toEqual([]);
        expect(s1.update).toHaveBeenCalledTimes(1);
        expect(tituloV2(ultimoUpdate(s1))).toMatch(/mano 3/);
        expect(s2.reply.mock.calls[0][0]).toMatchObject({ flags: MessageFlags.Ephemeral });
        expect(s2.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(s2.update).not.toHaveBeenCalled();

        // Y se termina con el botón nuevo de la mano 3.
        const idMano3 = idsV2(ultimoUpdate(s1)).find((id) => id.endsWith("_piedra"));
        expect(idMano3).toBe("casino_ppt3_sig_3_piedra");
        const fin = boton(u, idMano3, { messageId: "mensaje-serie" });
        await pulsar(fin);
        expect(tituloV2(ultimoUpdate(fin))).toBe("🎉 ¡Ganaste la serie!");
        expect(pptSerieSistema.de(u)).toBeNull();
        expect(saldo(u)).toBe(1100);
        expect(filasPpt(u).map((f) => f.resultado)).toEqual([100]);
    });

    test("pulsar el botón antiguo mucho después, con la serie en otra mano, no juega ni bloquea", async () => {
        const u = jugador();
        duendeSaca(0.7, 0.4, 0.7);
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-serie" }));
        const viejo = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        await pulsar(viejo);
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);
        expect(tituloV2(ultimoUpdate(viejo))).toMatch(/mano 3/);

        const tarde = boton(u, "casino_ppt3_sig_tijera", { messageId: "mensaje-serie" });
        await pulsar(tarde);
        expect(tarde.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(tarde.update).not.toHaveBeenCalled();
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);
        expect(saldo(u)).toBe(900);

        const idMano3 = idsV2(ultimoUpdate(viejo)).find((id) => id.endsWith("_piedra"));
        const fin = boton(u, idMano3, { messageId: "mensaje-serie" });
        await pulsar(fin);
        expect(tituloV2(ultimoUpdate(fin))).toBe("🎉 ¡Ganaste la serie!");
        expect(pptSerieSistema.de(u)).toBeNull();
        expect(saldo(u)).toBe(1100);
    });

    test("un botón antiguo de otro mensaje (serie anterior) no toca la serie en curso", async () => {
        const u = jugador();
        duendeSaca(0.7, 0.4);
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-nuevo" }));
        const viejo = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-viejo" });
        await pulsar(viejo);
        expect(viejo.reply.mock.calls[0][0]).toMatchObject({ flags: MessageFlags.Ephemeral });
        expect(viejo.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(viejo.update).not.toHaveBeenCalled();
        expect(pptSerieSistema.de(u).manos).toHaveLength(1);
        expect(saldo(u)).toBe(900);
    });

    test("una serie a medias de antes del arreglo acepta el botón antiguo una vez y luego sigue con los nuevos", async () => {
        const u = jugador();
        duendeSaca(0.7, 0.4, 0.7);
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-serie" }));
        const serie = pptSerieSistema.de(u);
        delete serie.mensajeId;
        delete serie.botonAntiguoUsado;

        const viejo = boton(u, "casino_ppt3_sig_piedra");
        await pulsar(viejo);
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);
        expect(tituloV2(ultimoUpdate(viejo))).toMatch(/mano 3/);

        const repetido = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        await pulsar(repetido);
        expect(repetido.reply.mock.calls[0][0].content).toMatch(/ya se jugó/);
        expect(repetido.update).not.toHaveBeenCalled();
        expect(pptSerieSistema.de(u).manos).toHaveLength(2);

        const idMano3 = idsV2(ultimoUpdate(viejo)).find((id) => id.endsWith("_piedra"));
        const fin = boton(u, idMano3, { messageId: "mensaje-serie" });
        await pulsar(fin);
        expect(tituloV2(ultimoUpdate(fin))).toBe("🎉 ¡Ganaste la serie!");
        expect(saldo(u)).toBe(1100);
    });

    test("otra persona no puede pulsar el botón antiguo", async () => {
        const u = jugador();
        const otro = jugador();
        duendeSaca(0.7);
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-serie" }));
        const ajeno = boton(otro, "casino_ppt3_sig_piedra", { dueno: u, messageId: "mensaje-serie" });
        await pulsar(ajeno);
        expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
        expect(ajeno.update).not.toHaveBeenCalled();
        expect(pptSerieSistema.de(u).manos).toHaveLength(1);
        expect(saldo(u)).toBe(900);
        expect(saldo(otro)).toBe(1000);
    });

    test("si la serie ya terminó o se perdió con un reinicio, el botón antiguo no juega ni cobra", async () => {
        const u = jugador();
        duendeSaca(0.7, 0.7);
        await pulsar(boton(u, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-serie" }));
        const fin = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        await pulsar(fin);
        expect(pptSerieSistema.de(u)).toBeNull();
        expect(saldo(u)).toBe(1100);

        const trasFin = boton(u, "casino_ppt3_sig_piedra", { messageId: "mensaje-serie" });
        await pulsar(trasFin);
        expect(textoV2(ultimoUpdate(trasFin))).toMatch(/ya no está en curso/);
        expect(saldo(u)).toBe(1100);
        expect(filasPpt(u)).toHaveLength(1);

        // A mitad de serie sin poder continuarla (abandonada o perdida con un reinicio): lo apostado vuelve y el botón
        // antiguo no reanuda ni cobra. El reembolso de verdad al reiniciar ya lo prueba pptMejorDeTres.
        const v = jugador();
        duendeSaca(0.4);
        await pulsar(boton(v, "casino_ppt3_ini_100_piedra", { messageId: "mensaje-reinicio" }));
        expect(saldo(v)).toBe(900);
        expect(pptSerieSistema.abandonar(v)).toBe(true);
        expect(saldo(v)).toBe(1000);
        const trasReinicio = boton(v, "casino_ppt3_sig_piedra", { messageId: "mensaje-reinicio" });
        await pulsar(trasReinicio);
        expect(textoV2(ultimoUpdate(trasReinicio))).toMatch(/ya no está en curso/);
        expect(saldo(v)).toBe(1000);
        expect(filasPpt(v)).toEqual([]);
    });
});
