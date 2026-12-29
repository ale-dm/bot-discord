// 🎙️ Horas de voz del mes en /perfil (#686): tabla xp_voz_diaria, se rellena al sumar voz_segundos y la ficha
// muestra el total y lo del mes, avisando desde qué día se cuenta si el mes está a medias. BD en memoria, sin Discord.
const db = require("../src/core/db");
const { handleVoiceStateUpdate } = require("../src/systems/xp/actividad");
const vozDiaria = require("../src/systems/xp/vozDiaria");
const xp = require("../src/systems/xpSystem");
const perfilPanel = require("../src/paneles/perfil");
const { campo: campoV2 } = require("./helpers/v2");

let n = 0;
const nuevoGuild = () => `pr-voz-dia-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });

function estadoVoz({ channelId = "voz-1", selfMute = false } = {}) {
    const humanos = [{ user: { bot: false } }, { user: { bot: false } }];
    return {
        channelId,
        channel: { members: { filter: (fn) => ({ size: humanos.filter(fn).length }) } },
        selfMute,
        selfDeaf: false,
        serverMute: false,
        serverDeaf: false,
    };
}

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
});
afterEach(() => {
    jest.useRealTimers();
});

test("al terminar un tramo en voz suma los segundos también al día de Madrid en xp_voz_diaria", () => {
    const g = nuevoGuild();
    const u = "persona";
    jest.setSystemTime(new Date("2026-12-16T23:30:00Z")); // ya es 17 de diciembre en Madrid
    handleVoiceStateUpdate({ id: u, guild: { id: g }, channelId: null }, { id: u, guild: { id: g }, ...estadoVoz() });
    jest.setSystemTime(new Date("2026-12-16T23:40:00Z"));
    handleVoiceStateUpdate({ id: u, guild: { id: g }, ...estadoVoz() }, { id: u, guild: { id: g }, ...estadoVoz({ selfMute: true }) });

    const acumulado = db.prepare("SELECT voz_segundos FROM xp_users WHERE guildId = ? AND userId = ?").get(g, u);
    const dia = db.prepare("SELECT dia, segundos FROM xp_voz_diaria WHERE guildId = ? AND userId = ?").get(g, u);
    expect(acumulado.voz_segundos).toBe(600);
    expect(dia).toEqual({ dia: "2026-12-17", segundos: 600 });
});

test("sumarHoy acumula en el mismo día y el mes separa sus días del mes anterior", () => {
    const g = nuevoGuild();
    vozDiaria.sumarHoy(g, "u", 1800, Date.parse("2026-11-30T12:00:00Z"));
    vozDiaria.sumarHoy(g, "u", 900, Date.parse("2026-12-01T12:00:00Z"));
    vozDiaria.sumarHoy(g, "u", 600, Date.parse("2026-12-16T12:00:00Z"));
    vozDiaria.sumarHoy(g, "u", 300, Date.parse("2026-12-16T18:00:00Z"));

    expect(vozDiaria.segundosDelMes(g, "u", "2026-12-16")).toBe(1800);
    expect(vozDiaria.resumenMes(g, "u", Date.parse("2026-12-16T20:00:00Z"))).toEqual({
        dia: "2026-12-16",
        segundosDelMes: 1800,
        desde: "2026-11-30",
    });
    expect(xp.getVozMes(g, "u", Date.parse("2026-12-16T20:00:00Z")).segundosDelMes).toBe(1800);
});

test("la ficha muestra el total y lo del mes, con «desde el» si el mes empezó a media cuenta", async () => {
    const g = nuevoGuild();
    db.prepare("INSERT INTO xp_users (guildId, userId, voz_segundos) VALUES (?, 'u', ?)").run(g, Math.round(12.3 * 3600));
    vozDiaria.sumarHoy(g, "u", Math.round(2.1 * 3600), Date.parse("2026-12-16T12:00:00Z"));

    const embed = await perfilPanel.buildPerfil(guild(g), "u", "u");
    const voz = campoV2(embed, "🎙️ Voz");
    expect(voz).toBe("12,3 h · 2,1 h este mes (desde el 16/12)");
});

test("si el mes se cuenta desde el día 1 no se añade el aviso de desde cuándo", async () => {
    const g = nuevoGuild();
    vozDiaria.sumarHoy(g, "u", 3600, Date.parse("2026-12-01T10:00:00Z"));
    vozDiaria.sumarHoy(g, "u", 900, Date.parse("2026-12-16T10:00:00Z"));

    const embed = await perfilPanel.buildPerfil(guild(g), "u", "u");
    const voz = campoV2(embed, "🎙️ Voz");
    expect(voz).toBe("0,0 h · 1,3 h este mes");
});

test("sin voz registrada en el servidor no sale «desde el», ni en el perfil propio ni en el ajeno", async () => {
    const g = nuevoGuild();
    const propio = await perfilPanel.buildPerfil(guild(g), "u", "u");
    expect(campoV2(propio, "🎙️ Voz")).toBe("0,0 h · 0,0 h este mes");
    expect(JSON.stringify(propio)).not.toContain("desde el");

    const ajeno = await perfilPanel.buildPerfil(guild(g), "mirando", "u");
    expect(campoV2(ajeno, "🎙️ Voz")).toBe("0,0 h · 0,0 h este mes");
    expect(JSON.stringify(ajeno)).not.toContain("desde el");
});

test("una persona sin voz en un servidor con voz parcial mantiene el aviso del servidor, también en el perfil ajeno", async () => {
    const g = nuevoGuild();
    vozDiaria.sumarHoy(g, "otra", 3600, Date.parse("2026-12-05T12:00:00Z"));

    const propio = await perfilPanel.buildPerfil(guild(g), "u", "u");
    expect(campoV2(propio, "🎙️ Voz")).toBe("0,0 h · 0,0 h este mes (desde el 05/12)");

    const ajeno = await perfilPanel.buildPerfil(guild(g), "mirando", "u");
    expect(campoV2(ajeno, "🎙️ Voz")).toBe("0,0 h · 0,0 h este mes (desde el 05/12)");
});
