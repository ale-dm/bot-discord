// Ventajas de nivel de Plex/Seerr (#806), sesión de cine (#807), sorteos y lotería (#808) y memoria del Duende (#804).
const db = require("../src/core/db");
const ventajas = require("../src/systems/ventajas");
const seerrCupo = require("../src/systems/seerrCupo");
const seerrClient = require("../src/services/seerrClient");
const loteria = require("../src/systems/loteria");
const sorteos = require("../src/systems/sorteos");
const plex = require("../src/commands/plex/plex");
const perfiles = require("../src/systems/duende/perfiles");

let n = 0;
const nuevo = (p) => `${p}-${++n}`;
const conNivel = (guildId, userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, xp, nivel, xp_total) VALUES (?, ?, 0, ?, 0)").run(guildId, userId, nivel);

afterEach(() => jest.restoreAllMocks());

test("#806: el límite de pedidos de Seerr sube en los niveles 8, 16 y 25", () => {
    jest.spyOn(seerrClient, "getConfig").mockReturnValue({ url: "x", apiKey: "y", dailyRequestLimit: 2 });
    const G = nuevo("g-ventaja-seerr");
    const n8 = nuevo("u-seerr");
    const n16 = nuevo("u-seerr");
    const n25 = nuevo("u-seerr");
    const bajo = nuevo("u-seerr");
    conNivel(G, n8, 8);
    conNivel(G, n16, 16);
    conNivel(G, n25, 25);
    conNivel(G, bajo, 0);
    expect(seerrCupo.limiteDiario(G, bajo)).toBe(2);
    expect(seerrCupo.limiteDiario(G, n8)).toBe(3);
    expect(seerrCupo.limiteDiario(G, n16)).toBe(4);
    expect(seerrCupo.limiteDiario(G, n25)).toBe(5);
    seerrCupo.gastar(G, n8);
    seerrCupo.gastar(G, n8);
    seerrCupo.gastar(G, n8);
    expect(seerrCupo.comprobar(G, n8).ok).toBe(false);
});

test("#806: un límite diario de Seerr de 0 sigue siendo sin límite aunque haya ventaja", () => {
    jest.spyOn(seerrClient, "getConfig").mockReturnValue({ url: "x", apiKey: "y", dailyRequestLimit: 0 });
    const G = nuevo("g-ventaja-seerr-cero");
    const u = nuevo("u-seerr-cero");
    conNivel(G, u, 25);
    expect(seerrCupo.limiteDiario(G, u)).toBe(0);
    for (let i = 0; i < 10; i++) {
        expect(seerrCupo.comprobar(G, u).ok).toBe(true);
        seerrCupo.gastar(G, u);
    }
    expect(seerrCupo.comprobar(G, u).ok).toBe(true);
});

test("#807: convocar una sesión de cine exige el nivel 20", async () => {
    const G = nuevo("g-ventaja-cine");
    const bajo = nuevo("u-cine");
    const alto = nuevo("u-cine");
    conNivel(G, bajo, 19);
    conNivel(G, alto, 20);
    const interaccion = (userId) => ({
        customId: "plex_cine",
        guildId: G,
        user: { id: userId },
        reply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    });
    const sin = interaccion(bajo);
    await plex.handleButton({}, sin);
    expect(sin.showModal).not.toHaveBeenCalled();
    expect(sin.reply.mock.calls[0][0].content).toContain("nivel 20");
    const con = interaccion(alto);
    await plex.handleButton({}, con);
    expect(con.showModal).toHaveBeenCalledTimes(1);
    const modal = {
        customId: "plex_modal_cine",
        guildId: G,
        channelId: "c",
        user: { id: bajo },
        fields: { getTextInputValue: () => "Dune", getStringSelectValues: () => ["23"], getRadioGroup: () => "no" },
        reply: jest.fn(async () => {}),
        fetchReply: jest.fn(async () => ({ id: "m" })),
    };
    await plex.handleModal({}, modal);
    expect(modal.reply.mock.calls[0][0].content).toContain("nivel 20");
    expect(db.prepare("SELECT COUNT(*) AS n FROM cine_sesiones WHERE guildId = ?").get(G).n).toBe(0);
});

test("#808: la lotería da boletos extra en los niveles 20 y 30", () => {
    const G = nuevo("g-ventaja-loteria");
    db.prepare("DELETE FROM loteria_boletos WHERE sorteo_id IN (SELECT id FROM loteria_sorteos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM loteria_sorteos WHERE guildId = ?").run(G);
    const u20 = nuevo("u-loteria");
    const u30 = nuevo("u-loteria");
    const bajo = nuevo("u-loteria");
    conNivel(G, u20, 20);
    conNivel(G, u30, 30);
    conNivel(G, bajo, 0);
    expect(loteria.maxBoletosDe(G, bajo)).toBe(10);
    expect(loteria.maxBoletosDe(G, u20)).toBe(11);
    expect(loteria.maxBoletosDe(G, u30)).toBe(12);
});

test("#808: en los sorteos, quien tiene más nivel pesa más al elegir ganador", () => {
    const elige = (rng, pesoA) =>
        sorteos.elegirGanadores(
            ["a", "b"],
            1,
            () => rng,
            (id) => (id === "a" ? pesoA : pesoA === 3 ? 1 : 3),
        );
    // Con pesos 3:1 la frontera está en 3/4 = 0.75; con 1:3, en 1/4 = 0.25.
    expect(elige(0.74, 3)).toEqual(["a"]);
    expect(elige(0.76, 3)).toEqual(["b"]);
    expect(elige(0.24, 1)).toEqual(["a"]);
    expect(elige(0.26, 1)).toEqual(["b"]);
});

test("#808: cerrar el sorteo pasa los pesos de las ventajas de nivel", () => {
    const G = nuevo("g-ventaja-sorteo");
    const alto = nuevo("u-sorteo");
    const bajo = nuevo("u-sorteo");
    conNivel(G, alto, 20); // ventaja de sorteos: +1 (peso 2 frente a 1)
    const crearSorteo = () =>
        sorteos.crear({
            guildId: G,
            channelId: "canal",
            premioTipo: "dinero",
            premioValor: 100,
            premioNombre: "100",
            ganadores: 1,
            horas: 1,
            creadorId: "admin",
            ahora: Date.UTC(2026, 0, 1),
        }).sorteo;
    const s1 = crearSorteo();
    jest.spyOn(Math, "random").mockReturnValue(0.66); // < 2/3: gana el de peso 2
    expect(sorteos.cerrar(s1.id, [alto, bajo], s1.fin).ganadores[0].userId).toBe(alto);
    const s2 = crearSorteo();
    jest.spyOn(Math, "random").mockReturnValue(0.67); // > 2/3: gana el de peso 1
    expect(sorteos.cerrar(s2.id, [alto, bajo], s2.fin).ganadores[0].userId).toBe(bajo);
});

test("#804: el Duende guarda más notas desde el nivel 12 y pasa más al prompt", () => {
    const G = nuevo("g-ventaja-memoria");
    const alto = nuevo("u-memoria");
    const bajo = nuevo("u-memoria");
    conNivel(G, alto, 12);
    conNivel(G, bajo, 0);
    for (let i = 0; i < 30; i++) perfiles.anotar({ id: alto, username: alto }, `nota ${i}`, alto, G);
    for (let i = 0; i < 30; i++) perfiles.anotar({ id: bajo, username: bajo }, `nota ${i}`, bajo, G);
    expect(perfiles.perfilDe({ id: alto, username: alto }).notas).toHaveLength(25);
    expect(perfiles.perfilDe({ id: bajo, username: bajo }).notas).toHaveLength(15);
    expect(perfiles.maxNotasRelevantesDe(G, alto)).toBe(10);
    expect(perfiles.maxPerfilPromptDe(G, alto)).toBeGreaterThan(perfiles.MAX_PERFIL_PROMPT);
    expect(ventajas.VENTAJAS.duende_memoria).toBeDefined();
});
