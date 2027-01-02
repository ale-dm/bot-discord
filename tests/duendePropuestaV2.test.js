// 🧙 Propuesta del Duende en Components V2 (#1315): la propuesta de préstamo y su resumen salen en V2 con los mismos
// textos y botones; las propuestas publicadas antes del cambio se aceptan una sola vez (doble clic incluido), solo por
// su destinatario y, si Discord no deja editar el mensaje antiguo, la pantalla se abre en un mensaje privado V2.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const propuestas = require("../src/paneles/duendeEconomia");
const botones = require("../src/juegos/retos/duende");
const enviar = require("../src/services/duende/chat/enviar");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones: botonesDe } = require("./helpers/v2");

const EPHEMERAL = MessageFlags.Ephemeral;
const G = "g-propuesta-v2";
const ANA = "dp2-ana";
const OTRO = "dp2-otro";

const usuario = (id) => {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET saldo = 0, enMano = 0, negro = 0 WHERE userId = ?").run(id);
    return id;
};
const efectivo = (id) => dinero.efectivo(id);
const idAntiguo = (accion, p) => propuestas.idBoton(accion, { tipo: "prestamo", cantidad: 300, caduca: Date.now() + 60_000, ...p });

const comprobarV2 = (payload, { edicion = false } = {}) => {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.allowedMentions).toEqual({ parse: [] });
    if (edicion) {
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
    } else {
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
    }
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
};

const interaccionAntigua = (userId, customId, extra = {}) => ({
    guildId: G,
    channelId: "canal-eco",
    customId,
    user: { id: userId, username: userId, tag: userId },
    client: {},
    message: {
        id: `msg-antiguo-${customId}`,
        content: "",
        embeds: [{ data: { title: "Propuesta antigua del Duende", description: "en embed" } }],
    },
    reply: jest.fn(async () => ({})),
    update: jest.fn(async () => ({})),
    followUp: jest.fn(async () => ({})),
    ...extra,
});

beforeEach(() => {
    db.prepare("DELETE FROM prestamos_duende WHERE userId LIKE 'dp2-%'").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'dp2-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'dp2-%'").run();
    db.prepare("DELETE FROM apuestas_partidos WHERE match_id LIKE 'dp2-%'").run();
    usuario(ANA);
});

test("la propuesta de préstamo sale en Components V2 con el mismo texto y los botones Acepto y No", () => {
    const payload = propuestas.mensajePropuesta({ tipo: "prestamo", userId: ANA, cantidad: 500 });
    comprobarV2(payload);
    expect(texto(payload)).toContain("## 🧙 El Duende te presta 500 🪙");
    expect(texto(payload)).toContain(`<@${ANA}>, devuelves **550** 🪙 (un 10 % más) en 7 días`);
    expect(texto(payload)).toContain("-# No se mueve dinero hasta que aceptes · la propuesta caduca a los 10 minutos");
    expect(ids(payload)).toEqual([
        expect.stringMatching(/^duende_acepto_prestamo_dp2-ana_500_[0-9a-z]+$/),
        expect.stringMatching(/^duende_no_prestamo_dp2-ana_500_[0-9a-z]+$/),
    ]);
    expect(botonesDe(payload).map((b) => b.label)).toEqual(["✅ Acepto", "❌ No"]);
});

test("las propuestas de reto y apuesta, el cierre y el resumen del préstamo también salen en V2 y caben", () => {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte) VALUES (?, ?, ?, ?, 'abierto', 'laliga')",
    ).run("dp2-partido", "A".repeat(500), "B".repeat(500), new Date(Date.now() + 3600_000).toISOString());
    const pantallas = [
        propuestas.mensajePropuesta({ tipo: "ppt", userId: ANA, cantidad: 100 }),
        propuestas.mensajePropuesta({ tipo: "partido", userId: ANA, cantidad: 100, matchId: "dp2-partido", eleccion: "home" }),
        propuestas.mensajeCerrada({ userId: ANA }, "no"),
        propuestas.mensajeCerrada({ userId: ANA }, "caducada"),
        propuestas.mensajePrestamo({ userId: ANA, cantidad: 300, total: 330, vence_en: Date.now() + 7 * 24 * 3600_000 }),
    ];
    for (const payload of pantallas) comprobarV2(payload);
    expect(texto(pantallas[0])).toContain("## 🧙 El Duende te reta a 🪨 Piedra, papel o tijera");
    expect(texto(pantallas[1])).toContain("## 🧙 Apuesta contra el Duende");
    expect(texto(pantallas[2])).toContain(`❌ <@${ANA}> ha dicho que no. No se ha movido dinero.`);
    expect(texto(pantallas[3])).toContain("⌛ Esta propuesta ha caducado: pídesela otra vez al Duende.");
    expect(texto(pantallas[4])).toContain("## 🧙 Préstamo del Duende: 300 🪙");
    expect(texto(pantallas[4])).toContain(`<@${ANA}> tiene **300** 🪙 más en el efectivo.`);
    expect(texto(pantallas[4])).toMatch(/Devuelve \*\*330\*\* 🪙 antes del <t:\d+:f>/);
});

test("enviar la propuesta mantiene V2 y lo privado", async () => {
    const publica = { editReply: jest.fn(async () => {}), followUp: jest.fn(async () => {}), ephemeral: false };
    await enviar.enviarRespuestaTexto(publica, {
        sendText: "Toma.",
        gifUrl: null,
        propuestas: [{ tipo: "prestamo", userId: ANA, cantidad: 500 }],
    });
    const payload = publica.followUp.mock.calls[0][0];
    comprobarV2(payload);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(texto(payload)).toContain("## 🧙 El Duende te presta 500 🪙");

    const privada = { editReply: jest.fn(async () => {}), followUp: jest.fn(async () => {}), ephemeral: true };
    await enviar.enviarRespuestaTexto(privada, {
        sendText: "Toma.",
        gifUrl: null,
        propuestas: [{ tipo: "prestamo", userId: ANA, cantidad: 500 }],
    });
    expect(privada.followUp.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
    comprobarV2(privada.followUp.mock.calls[0][0]);
});

test("aceptar una propuesta publicada antes del cambio funciona una sola vez, también con doble clic", async () => {
    const acepto = idAntiguo("acepto", { userId: ANA });
    const a1 = interaccionAntigua(ANA, acepto);
    const a2 = interaccionAntigua(ANA, acepto);
    await Promise.all([botones.handleButton(null, a1), botones.handleButton(null, a2)]);
    expect(efectivo(ANA)).toBe(300);
    expect(db.prepare("SELECT COUNT(*) AS n FROM prestamos_duende WHERE userId = ?").get(ANA).n).toBe(1);
    expect(db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ? AND tipo = 'prestamo'").get(ANA).n).toBe(1);
    const hechos = [a1, a2].filter((i) => i.update.mock.calls.length === 1);
    expect(hechos).toHaveLength(1);
    const resumen = hechos[0].update.mock.calls[0][0];
    comprobarV2(resumen, { edicion: true });
    expect(texto(resumen)).toContain("## 🧙 Préstamo del Duende: 300 🪙");
    const rechazos = [a1, a2].filter((i) => i.reply.mock.calls.length === 1);
    expect(rechazos).toHaveLength(1);
    expect(rechazos[0].reply.mock.calls[0][0].content).toMatch(/Ya tienes un préstamo/);
    expect(efectivo(ANA)).toBe(300);
});

test("otra persona no puede aceptar una propuesta publicada antes del cambio", async () => {
    usuario(OTRO);
    const acepto = idAntiguo("acepto", { userId: ANA });
    const ajeno = interaccionAntigua(OTRO, acepto);
    await botones.handleButton(null, ajeno);
    expect(ajeno.update).not.toHaveBeenCalled();
    expect(ajeno.reply.mock.calls[0][0].content).toMatch(/^⛔/);
    expect(efectivo(ANA)).toBe(0);
    expect(efectivo(OTRO)).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM prestamos_duende WHERE userId = ?").get(ANA).n).toBe(0);
});

test("si Discord no deja editar la propuesta antigua, el resumen se abre en privado V2 y el préstamo se hace una vez", async () => {
    const acepto = idAntiguo("acepto", { userId: ANA });
    const rechaza = () =>
        jest.fn(async () => {
            throw new Error("Discord: Components V2 no se puede editar en este mensaje");
        });
    const i = interaccionAntigua(ANA, acepto, { update: rechaza() });
    await botones.handleButton(null, i);
    expect(i.update).toHaveBeenCalledTimes(1);
    expect(i.reply).toHaveBeenCalledTimes(1);
    const privado = i.reply.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("## 🧙 Préstamo del Duende: 300 🪙");
    expect(efectivo(ANA)).toBe(300);

    const otra = interaccionAntigua(ANA, acepto, { update: rechaza() });
    await botones.handleButton(null, otra);
    expect(otra.update).not.toHaveBeenCalled();
    expect(otra.reply.mock.calls[0][0].content).toMatch(/Ya tienes un préstamo/);
    expect(efectivo(ANA)).toBe(300);
});

test("rechazar o caducar una propuesta antigua se cierra en V2 sin mover dinero", async () => {
    const iNo = interaccionAntigua(ANA, idAntiguo("no", { userId: ANA }));
    await botones.handleButton(null, iNo);
    const no = iNo.update.mock.calls[0][0];
    comprobarV2(no, { edicion: true });
    expect(texto(no)).toContain(`❌ <@${ANA}> ha dicho que no. No se ha movido dinero.`);

    const caducada = idAntiguo("acepto", { userId: ANA, caduca: Date.now() - 1000 });
    const iCaducada = interaccionAntigua(ANA, caducada);
    await botones.handleButton(null, iCaducada);
    const aviso = iCaducada.update.mock.calls[0][0];
    comprobarV2(aviso, { edicion: true });
    expect(texto(aviso)).toContain("⌛ Esta propuesta ha caducado: pídesela otra vez al Duende.");
    expect(efectivo(ANA)).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM prestamos_duende WHERE userId = ?").get(ANA).n).toBe(0);
});
