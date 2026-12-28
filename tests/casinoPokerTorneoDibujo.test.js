// 🃏🏆 Póker y torneo dibujados (#1019): escenas legibles (también con 6 jugadores y nombres largos), las cartas
// privadas nunca salen en el mensaje público antes del final, si falla el dibujo o Discord se juega y se paga igual,
// los mensajes antiguos en embed pasan a V2 desde botones y cron, el torneo solo se redibuja si ha cambiado, y el
// doble clic o quien no está en la mano no cobra ni ve cartas ajenas.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const impuestos = require("../src/systems/impuestos");
const mesas = require("../src/systems/poker/mesas");
const mano = require("../src/systems/poker/mano");
const torneos = require("../src/systems/torneos");
const juego = require("../src/discord/envios/poker");
const enviosTorneos = require("../src/discord/envios/torneos");
const pokerCmd = require("../src/commands/juegos/poker");
const torneoCmd = require("../src/commands/juegos/torneo");
const pokerDibujo = require("../src/paneles/pokerDibujo");
const torneoDibujo = require("../src/paneles/torneoDibujo");
const { mensajeMesa, vistaMesa } = require("../src/paneles/poker");
const { mensajeTorneo, vistaTorneo } = require("../src/paneles/torneo");
const { conImagen, FLAG_V2 } = require("../src/paneles/v2");
const { MessageFlags } = require("discord.js");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, botones, ids } = require("./helpers/v2");

let n = 0;
const nuevaGuild = () => `g-dib-${++n}`;
const usuario = (nombre, efectivo = 5000) => {
    const id = `dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    db.prepare("INSERT OR REPLACE INTO usuarios (id, nombre) VALUES (?, ?)").run(id, nombre);
    return id;
};
const efectivo = (id) => dinero.cuenta(id).efectivo;
const impuestoDe = (guildId, premio) => impuestos.calcularImpuesto(guildId, "casino", premio)?.impuesto || 0;
const tienePng = (p) => Buffer.isBuffer(p.files?.[0]?.attachment) && p.files[0].attachment[0] === 0x89;
const jsonPayload = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const nombreDeAdjunto = (payload) => payload.files?.[0]?.name || payload.files?.[0]?.attachment?.name || null;
const nombreDeGaleria = (payload) => {
    const j = jsonPayload(payload);
    let url = null;
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return;
        if (Array.isArray(c)) return c.forEach(recorrer);
        if (c.type === 12) for (const item of c.items || []) if (typeof item?.media?.url === "string") url = item.media.url;
        for (const h of Array.isArray(c.components) ? c.components : []) recorrer(h);
    };
    recorrer(j.components);
    return url?.startsWith("attachment://") ? url.slice("attachment://".length) : null;
};
const textosPayload = (p) => {
    const j = jsonPayload(p);
    const lista = [];
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return;
        if (Array.isArray(c)) {
            for (const h of c) recorrer(h);
            return;
        }
        if (c.type === 10) lista.push(c.content || "");
        for (const h of Array.isArray(c.components) ? c.components : []) recorrer(h);
    };
    recorrer(j.components);
    return lista.join("\n");
};

function mensajeFalso(adjunto) {
    if (!adjunto) return { id: "m-editado", components: [] };
    return {
        id: "m-editado",
        components: [
            {
                type: 17,
                components: [
                    {
                        type: 12,
                        items: [{ media: { url: `https://cdn.discordapp.com/attachments/987/${adjunto.id}/${adjunto.filename}` } }],
                    },
                ],
            },
        ],
    };
}

/** Canal falso que valida como Discord las galerías V2 y anota cada edición. */
function canalFalso({ fallarEdicion = false } = {}) {
    const edits = [];
    const envios = [];
    let adjunto = null;
    const canal = {
        id: "c-falso",
        send: jest.fn(async (payload) => {
            envios.push(payload);
            const nombre = nombreDeAdjunto(payload);
            if (nombre) adjunto = { id: String(100000 + ++n), filename: nombre };
            return { id: `m-${++n}` };
        }),
        messages: {
            edit: jest.fn(async (id, payload) => {
                if (fallarEdicion) throw new Error("Discord caído");
                const nombre = nombreDeAdjunto(payload);
                if (nombre) {
                    adjunto = { id: String(100000 + ++n), filename: nombre };
                    edits.push({ id, payload });
                    return mensajeFalso(adjunto);
                }
                const referenciado = nombreDeGaleria(payload);
                if (referenciado) {
                    const lista = Array.isArray(payload.attachments) ? payload.attachments : [];
                    const valido =
                        Boolean(adjunto) &&
                        lista.some((a) => a && a.filename === referenciado && a.id === adjunto.id && typeof a.id === "string");
                    if (!valido) throw new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND");
                }
                edits.push({ id, payload });
                return mensajeFalso(adjunto);
            }),
        },
    };
    return { canal, edits, envios };
}

const clienteFalso = (canal, guildId = null) => ({
    channels: { fetch: jest.fn(async () => canal) },
    guilds: { cache: new Map(guildId ? [[guildId, {}]] : []) },
});

function interaccion(userId, extra = {}) {
    const i = {
        guildId: extra.guildId,
        channelId: extra.channelId || "c-sala",
        user: { id: userId, username: userId, tag: `${userId}#0` },
        message: { id: extra.messageId || "m-panel", interaction: { user: { id: userId } } },
        memberPermissions: { has: () => false },
        fields: { getTextInputValue: () => "2000" },
        options: { getString: () => null, getInteger: () => null },
        reply: jest.fn(async (payload) => {
            i.payloads.push(payload);
            return { resource: { message: { id: extra.messageId || `msg-${++n}` } } };
        }),
        fetchReply: jest.fn(async () => ({ id: extra.messageId || `msg-${++n}` })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async (payload) => {
            i.payloads.push(payload);
            return { id: `follow-${++n}` };
        }),
        showModal: jest.fn(async () => {}),
        payloads: [],
        ...extra,
    };
    if (!extra.reply) i.reply = jest.fn(async (payload) => (i.payloads.push(payload), { resource: { message: { id: `msg-${++n}` } } }));
    i.member = i.member || { permissions: { has: () => false } };
    return i;
}

function expectLegible(svg) {
    const tamanos = [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(tamanos.length).toBeGreaterThan(0);
    expect(Math.min(...tamanos)).toBeGreaterThanOrEqual(22);
    expect(svg).not.toMatch(/<text[^>]*opacity=/);
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
}

const fijo = (v) => () => v;
const carta = (rango, palo, textoCarta) => ({ rango, palo, texto: textoCarta });
const pngFalso = () => Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function mesaConJugadores(guildId, nombres, compra = 2000, extra = {}) {
    const idsUsuarios = nombres.map((nombre) => usuario(nombre, 5000));
    const r = mesas.abrir({ guildId, channelId: "c-poker", userId: idsUsuarios[0], compra });
    for (let i = 1; i < idsUsuarios.length; i++) mesas.sentarse(r.mesa.id, idsUsuarios[i], compra);
    mesas.guardarMensaje(r.mesa.id, extra.messageId || "m-poker");
    return { mesaId: r.mesa.id, ids: idsUsuarios };
}

async function jugarManoCompleta(client, mesaId, rng) {
    const opciones = { rng, seguir: false, turnoMs: 600000 };
    for (let paso = 0; paso < 80; paso++) {
        const r = juego.enJuego.get(Number(mesaId));
        if (!r || r.mano.fin) break;
        const a = mano.acciones(r.mano);
        if (!a) break;
        await juego.actuar(client, mesaId, a.userId, { tipo: a.pasar ? "pasar" : "igualar" }, opciones);
    }
}

beforeEach(() => {
    db.prepare("DELETE FROM poker_asientos").run();
    db.prepare("DELETE FROM poker_mesas").run();
    db.prepare("DELETE FROM poker_stats").run();
    db.prepare("DELETE FROM torneo_inscritos").run();
    db.prepare("DELETE FROM torneos").run();
    jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(pngFalso());
    jest.spyOn(pokerDibujo, "renderizarPrivada").mockResolvedValue(pngFalso());
    jest.spyOn(torneoDibujo, "renderizarEscena").mockResolvedValue(pngFalso());
});

afterEach(() => {
    for (const id of [...juego.enJuego.keys()]) juego.limpiar(id);
    jest.restoreAllMocks();
});

describe("escenas de póker", () => {
    test("la mesa dibuja bote, cartas comunitarias, asientos y turno, sin cartas privadas y legible", () => {
        const vista = {
            mesa: 7,
            fase: "mano",
            bote: 1800,
            ciegas: { sb: 50, bb: 100 },
            cartas: [carta(14, "♠️", "A♠️"), carta(10, "♥️", "10♥️"), carta(7, "♦️", "7♦️")],
            asientos: [
                { nombre: "Ana", fichas: 4150, enMano: true, turno: false, retirado: false, allIn: false, ganador: false },
                { nombre: "Leo", fichas: 2300, enMano: true, turno: true, retirado: false, allIn: false, ganador: false },
                { nombre: "Marta", fichas: 900, enMano: true, turno: false, retirado: false, allIn: false, ganador: false },
                { nombre: "Tú", fichas: 3650, enMano: true, turno: false, retirado: false, allIn: false, ganador: false },
            ],
        };
        const svg = pokerDibujo.dibujarMesa(vista);
        expect(svg).toContain("BOTE 1.800");
        expect(svg).toContain("TURNO · Leo · ciegas 50/100");
        for (const nombre of ["Ana", "Leo", "Marta", "Tú"]) expect(svg).toContain(`>${nombre}</text>`);
        expect(svg).toContain(">A</text>");
        expect(svg).toContain(">10</text>");
        expect(svg).toContain(">7</text>");
        expect(svg).toContain("stroke-dasharray");
        expect(svg).toContain('cx="350" cy="210" rx="270" ry="140"');
        expect(svg).toContain("translate(179.00 150.00)");
        expect(svg).not.toContain("translate(0.00 166");
        // El asiento en turno tiene el borde verde; las dos cartas boca abajo no enseñan ningún rango.
        expect(svg).toContain(`stroke="${"#7dffa8"}" stroke-width="5"`);
        expect(svg).not.toContain(">K</text>");
        expect(svg).not.toContain(">Q</text>");
        expectLegible(svg);

        const final = pokerDibujo.dibujarMesa({
            ...vista,
            fase: "final",
            cartas: [carta(2, "♣️", "2♣️"), carta(3, "♣️", "3♣️"), carta(4, "♦️", "4♦️"), carta(5, "♥️", "5♥️"), carta(6, "♠️", "6♠️")],
            asientos: vista.asientos.map((a, i) => ({ ...a, turno: false, ganador: i === 1 })),
        });
        expect(final).toContain("GANA Leo");
        expect(final).toContain('stroke="#7dffa8" stroke-width="6"');
        expectLegible(final);

        const cerrada = pokerDibujo.dibujarMesa({ ...vista, fase: "cerrada", cartas: [], asientos: [], bote: 0 });
        expect(cerrada).toContain("MESA CERRADA");
        expect(cerrada).toContain("BOTE 0");
        expectLegible(cerrada);
    });

    test("con 6 jugadores se leen todos los asientos en móvil, también con nombres largos", () => {
        const vista = {
            fase: "mano",
            bote: 450,
            ciegas: { sb: 50, bb: 100 },
            cartas: [],
            asientos: [
                { nombre: "Ana", fichas: 6000, enMano: true, turno: false },
                { nombre: "Luis", fichas: 5950, enMano: true, turno: false },
                { nombre: "Marta", fichas: 5900, enMano: true, turno: true },
                { nombre: "Leo", fichas: 5850, enMano: true, turno: false },
                { nombre: "Eva", fichas: 5800, enMano: true, turno: false },
                { nombre: "Pablo", fichas: 5750, enMano: true, turno: false },
            ],
        };
        const svg = pokerDibujo.dibujarMesa(vista);
        for (const a of vista.asientos) expect(svg).toContain(`>${a.nombre}</text>`);
        expect(svg).toContain('x="40" y="24" width="190" height="64"');
        expect(svg).toContain('x="470" y="332" width="190" height="64"');
        expect(svg).toContain(`stroke="#7dffa8" stroke-width="5"`);
        expectLegible(svg);

        const largo = pokerDibujo.dibujarMesa({
            ...vista,
            asientos: vista.asientos.map((a, i) => ({
                ...a,
                nombre: i === 0 ? "Alejandro Magno de Macedonia" : a.nombre,
            })),
        });
        expect(largo).toContain("Alejandro Ma…");
        expect(largo).not.toContain("Alejandro Magno de Macedonia");
        expectLegible(largo);
    });

    test("el mensaje público (texto e imagen) no enseña las cartas privadas antes del final", async () => {
        const g = nuevaGuild();
        const { mesaId } = mesaConJugadores(g, ["Ana", "Luis"]);
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const spy = pokerDibujo.renderizarMesa;
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        const m = juego.enJuego.get(Number(mesaId)).mano;
        const privadas = m.jugadores.flatMap((j) => j.cartas.map((c) => c.texto));
        expect(privadas).toContain("2♠️");
        expect(privadas).toContain("3♠️");
        const vista = spy.mock.calls.at(-1)[0];
        expect(vista.asientos.every((a) => !("cartas" in a))).toBe(true);
        expect(JSON.stringify(vista)).not.toContain("2♠️");
        expect(vista.cartas).toEqual([]);
        const publico = edits.at(-1).payload;
        expect(publico.flags & FLAG_V2).toBe(FLAG_V2);
        expect(tienePng(publico)).toBe(true);
        for (const cartaTexto of privadas) {
            expect(textosPayload(publico)).not.toContain(cartaTexto);
            expect(cartaTexto).not.toBe("");
        }
        const svg = pokerDibujo.dibujarMesa(vista);
        expect(svg).not.toContain(">2</text>");
        expect(svg).not.toContain(">3</text>");
        expect(svg).not.toContain(">4</text>");
        expect(svg).not.toContain(">5</text>");
        expect(JSON.stringify(publico?.files?.[0]?.name || "")).toContain("poker.png");
        juego.limpiar(mesaId);

        // En la calle del flop la vista pública solo lleva las comunitarias (6♠️, 7♠️, 8♠️ con rng 0).
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        for (let paso = 0; paso < 10; paso++) {
            const r = juego.enJuego.get(Number(mesaId));
            if (!r || r.mano.calle !== "preflop") break;
            const a = mano.acciones(r.mano);
            await juego.actuar(
                client,
                mesaId,
                a.userId,
                { tipo: a.pasar ? "pasar" : "igualar" },
                {
                    rng: fijo(0),
                    seguir: false,
                    turnoMs: 600000,
                },
            );
        }
        const enFlop = juego.enJuego.get(Number(mesaId)).mano;
        const vistaFlop = vistaMesa(mesas.obtener(mesaId), enFlop);
        expect(vistaFlop.cartas.map((c) => c.texto)).toEqual(["6♠️", "7♠️", "8♠️"]);
        expect(JSON.stringify(vistaFlop)).not.toContain("2♠️");
        expect(textosPayload(edits.at(-1).payload)).not.toContain("2♠️");
        juego.limpiar(mesaId);
    });

    test("si falla el dibujo, la mano sigue, termina y se paga igual", async () => {
        const g = nuevaGuild();
        const {
            mesaId,
            ids: [u1, u2],
        } = mesaConJugadores(g, ["Ana", "Luis"]);
        pokerDibujo.renderizarMesa.mockRejectedValue(new Error("sin dibujo"));
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const rng = fijo(0);
        await juego.iniciarMano(client, mesaId, { rng, seguir: false, turnoMs: 600000 });
        expect(juego.enJuego.has(Number(mesaId))).toBe(true);
        expect(textosPayload(edits.at(-1).payload)).toContain("Antes del flop");
        await jugarManoCompleta(client, mesaId, rng);
        expect(juego.enJuego.has(Number(mesaId))).toBe(false);
        expect(mesas.obtener(mesaId).estado).toBe("esperando");
        const asientos = mesas.asientos(mesaId);
        expect(asientos.reduce((s, a) => s + a.fichas, 0)).toBe(4000);
        expect(mesas.stats(u1).manos).toBe(1);
        expect(mesas.stats(u2).manos).toBe(1);
        expect(edits.length).toBeGreaterThan(0);
        for (const { payload } of edits) {
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.content).toBeNull();
            expect(payload.embeds).toEqual([]);
            expect(payload.files).toBeUndefined();
        }
        expect(textosPayload(edits.at(-1).payload)).toMatch(/gana \*\*/);
        // Al levantarse los dos, el dinero vuelve entero: nadie ha perdido ni ganado fichas por el fallo.
        expect(mesas.levantarse(mesaId, u1).ok).toBe(true);
        expect(mesas.levantarse(mesaId, u2).ok).toBe(true);
        expect(efectivo(u1) + efectivo(u2)).toBe(10000);
    });

    test("la escena final pinta el ganador y las fichas reales que se acaban de guardar", async () => {
        const g = nuevaGuild();
        const { mesaId } = mesaConJugadores(g, ["Ana", "Luis"]);
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const spy = pokerDibujo.renderizarMesa;
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        await jugarManoCompleta(client, mesaId, fijo(0));
        const finalEdit = edits.at(-1).payload;
        expect(tienePng(finalEdit)).toBe(true);
        const vista = spy.mock.calls.at(-1)[0];
        expect(vista.fase).toBe("final");
        expect(vista.asientos.some((a) => a.ganador)).toBe(true);
        const asientosDb = mesas.asientos(mesaId);
        expect(vista.asientos.map((a) => a.nombre)).toEqual(["Ana", "Luis"]);
        expect(vista.asientos.map((a) => a.fichas)).toEqual(asientosDb.map((a) => a.fichas));
        expect(vista.asientos.reduce((s, a) => s + a.fichas, 0)).toBe(4000);
        expect(asientosDb.reduce((s, a) => s + a.fichas, 0)).toBe(4000);
        expect(textosPayload(finalEdit)).toMatch(/gana \*\*/);
    });

    test("un mensaje antiguo en embed de póker pasa a V2 al editarlo desde un botón y desde una edición automática", async () => {
        const g = nuevaGuild();
        const { mesaId } = mesaConJugadores(g, ["Ana", "Luis"], 2000, { messageId: "m-old-poker" });
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        // Botón: un tercero se sienta con el formulario y repinta la mesa.
        const u3 = usuario("Marta", 5000);
        const sentar = interaccion(u3, {
            customId: `poker_modal_sentarse_${mesaId}`,
            guildId: g,
            channelId: "c-poker",
            fields: { getTextInputValue: () => "2000" },
        });
        await pokerCmd.handleModal(client, sentar);
        expect(edits).toHaveLength(1);
        const trasBoton = edits[0].payload;
        expect(trasBoton.flags & FLAG_V2).toBe(FLAG_V2);
        expect(trasBoton.content).toBeNull();
        expect(trasBoton.embeds).toEqual([]);
        expect(trasBoton.attachments).toEqual([]);
        expect(tienePng(trasBoton)).toBe(true);

        // Edición automática: repartir y actuar repintan la mesa vieja en V2.
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        expect(edits).toHaveLength(2);
        expect(edits[1].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits[1].payload.content).toBeNull();
        expect(edits[1].payload.embeds).toEqual([]);
        const r = juego.enJuego.get(Number(mesaId));
        const a = mano.acciones(r.mano);
        await juego.actuar(
            client,
            mesaId,
            a.userId,
            { tipo: a.pasar ? "pasar" : "igualar" },
            {
                rng: fijo(0),
                seguir: false,
                turnoMs: 600000,
            },
        );
        expect(edits).toHaveLength(3);
        expect(edits[2].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits[2].payload.embeds).toEqual([]);
        juego.limpiar(mesaId);
    });

    test("pulsar dos veces seguidas no juega dos veces, fuera de turno no cambia nada y no enseña cartas ajenas", async () => {
        const g = nuevaGuild();
        const { mesaId } = mesaConJugadores(g, ["Ana", "Luis", "Marta"], 2000, { messageId: "m-acciones" });
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        const m = juego.enJuego.get(Number(mesaId)).mano;
        const quien = m.jugadores[m.turno].userId;
        const otro = m.jugadores.find((j) => j.userId !== quien).userId;

        const fuera = interaccion(otro, { customId: `poker_igualar_${mesaId}`, guildId: g, channelId: "c-salon" });
        await pokerCmd.handleButton(client, fuera);
        expect(fuera.reply.mock.calls[0][0].content).toMatch(/No es tu turno/);
        expect(mano.bote(m)).toBe(150);

        const primero = interaccion(quien, { customId: `poker_igualar_${mesaId}`, guildId: g, channelId: "c-salon" });
        await pokerCmd.handleButton(client, primero);
        expect(primero.deferUpdate).toHaveBeenCalledTimes(1);
        const boteTrasPrimero = mano.bote(m);
        const segundo = interaccion(quien, { customId: `poker_igualar_${mesaId}`, guildId: g, channelId: "c-salon" });
        await pokerCmd.handleButton(client, segundo);
        expect(segundo.reply.mock.calls[0][0].content).toMatch(/No es tu turno/);
        expect(mano.bote(m)).toBe(boteTrasPrimero);
        expect(Number(edits.length)).toBeGreaterThanOrEqual(2);

        // Mis cartas: quien no está en la mano no ve nada; quien juega ve solo las suyas en privado.
        const ajeno = interaccion(usuario("Intruso", 1000), { customId: `poker_cartas_${mesaId}`, guildId: g });
        await pokerCmd.handleButton(client, ajeno);
        expect(ajeno.reply.mock.calls[0][0].content).toMatch(/No estás en esta mano/);
        expect(ajeno.reply.mock.calls[0][0].files).toBeUndefined();

        const propias = interaccion(quien, { customId: `poker_cartas_${mesaId}`, guildId: g });
        await pokerCmd.handleButton(client, propias);
        const payload = propias.reply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(payload.files[0].name).toBe("poker-cartas.png");
        const cartasPropias = m.jugadores.find((j) => j.userId === quien).cartas.map((c) => c.texto);
        expect(textosPayload(payload)).not.toContain(cartasPropias[0]);
        const cartasAjenas = m.jugadores.find((j) => j.userId !== quien).cartas.map((c) => c.texto);
        expect(textosPayload(payload)).not.toContain(cartasAjenas[0]);
        juego.limpiar(mesaId);
    });

    test("si Discord no responde al editar la mesa, la mano termina y guarda las fichas y estadísticas", async () => {
        const g = nuevaGuild();
        const {
            mesaId,
            ids: [u1, u2],
        } = mesaConJugadores(g, ["Ana", "Luis"]);
        const { canal } = canalFalso({ fallarEdicion: true });
        const client = clienteFalso(canal, g);
        await juego.iniciarMano(client, mesaId, { rng: fijo(0), seguir: false, turnoMs: 600000 });
        await jugarManoCompleta(client, mesaId, fijo(0));
        expect(juego.enJuego.has(Number(mesaId))).toBe(false);
        expect(mesas.obtener(mesaId).estado).toBe("esperando");
        const total = mesas.asientos(mesaId).reduce((s, a) => s + a.fichas, 0);
        expect(total).toBe(4000);
        expect(mesas.stats(u1).manos).toBe(1);
        expect(mesas.stats(u2).manos).toBe(1);
    });
});

describe("torneo dibujado", () => {
    const filas = [
        { nombre: "Ana", neto: 3200, premio: 2500 },
        { nombre: "Leo", neto: 1850, premio: 1500 },
        { nombre: "Marta", neto: 640, premio: 1000 },
    ];

    test("el podio dibuja los tres primeros con su neto y su premio, y se lee en móvil", () => {
        const svg = torneoDibujo.dibujarEscena({
            titulo: "TORNEO DE RULETA",
            subtitulo: "bote 5.000 · acaba a las 23:00",
            filas,
        });
        expect(svg).toContain("TORNEO DE RULETA");
        expect(svg).toContain("bote 5.000 · acaba a las 23:00");
        for (const f of filas) expect(svg).toContain(`>${f.nombre}</text>`);
        for (const premio of ["2.500", "1.500", "1.000"]) expect(svg).toContain(`>${premio}</text>`);
        expect(svg).toContain(">+3.200</text>");
        expect(svg).toContain(">+1.850</text>");
        expect(svg).toContain(">+640</text>");
        expect(svg).toContain('x="275" y="160" width="150" height="180"');
        expect(svg).toContain('x="110" y="220" width="150" height="120"');
        expect(svg).toContain('x="440" y="255" width="150" height="85"');
        expectLegible(svg);

        const largo = torneoDibujo.dibujarEscena({
            titulo: "TORNEO DE TODOS LOS JUEGOS",
            subtitulo: "bote 500 · acaba a las 23:00",
            filas: [{ nombre: "Alejandro Magno de Macedonia", neto: -120, premio: null }, ...filas.slice(1)],
        });
        expect(largo).toContain("Alejandro M…");
        expect(largo).toContain(">-120</text>");
        expectLegible(largo);
    });

    test("se pinta en V2 con su podio y no redibuja si no ha cambiado la clasificación", async () => {
        const g = nuevaGuild();
        const ahora = Date.now();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora - 20 * 60000,
        ).torneo;
        const ids6 = ["Ana", "Luis", "Marta", "Leo", "Eva", "Pablo"].map((nombre) => usuario(nombre, 1000));
        const netos = [1200, 850, 600, 150, -200, -500];
        ids6.forEach((id, i) => {
            torneos.inscribir(t.id, id, ahora - 15 * 60000);
            db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
                id,
                new Date(ahora - 5 * 60000).toISOString(),
                netos[i],
            );
        });
        torneos.guardarMensaje(t.id, "c-tor", "m-tor-old");
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const spyDibujo = torneoDibujo.renderizarEscena;
        await enviosTorneos.revisar(client, ahora);
        expect(torneos.obtener(t.id).estado).toBe("en_curso");
        expect(edits).toHaveLength(1);
        expect(edits[0].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits[0].payload.content).toBeNull();
        expect(edits[0].payload.embeds).toEqual([]);
        expect(tienePng(edits[0].payload)).toBe(true);
        expect(spyDibujo).toHaveBeenCalledTimes(1);
        const vista = spyDibujo.mock.calls[0][0];
        expect(vista.filas.map((f) => f.nombre)).toEqual(["Ana", "Luis", "Marta"]);
        expect(vista.filas.map((f) => f.premio)).toEqual([300, 180, 120]);
        expect(vista.titulo).toBe("TORNEO DE RULETA");
        const limits = contarLimites(mensajeTorneo(torneos.obtener(t.id), { conImagen: true }));
        expect(limits.componentes).toBeLessThanOrEqual(40);
        expect(limits.caracteres).toBeLessThanOrEqual(4000);

        // Segunda vuelta sin cambios: no hay edición ni dibujo nuevo.
        await enviosTorneos.revisar(client, ahora + 1000);
        expect(edits).toHaveLength(1);
        expect(spyDibujo).toHaveBeenCalledTimes(1);
        expect(botones(mensajeTorneo(torneos.obtener(t.id)))[0].disabled).toBe(true);
        expect(titulo(mensajeTorneo(torneos.obtener(t.id)))).toContain("En juego");

        // Un resultado nuevo cambia la clasificación: se redibuja una vez.
        const ganadorNuevo = ids6[3];
        db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
            ganadorNuevo,
            new Date(ahora - 2 * 60000).toISOString(),
            3000,
        );
        await enviosTorneos.revisar(client, ahora + 2000);
        expect(edits).toHaveLength(2);
        expect(spyDibujo).toHaveBeenCalledTimes(2);
        expect(spyDibujo.mock.calls[1][0].filas[0].nombre).toBe("Leo");
        expect(ids(edits[1].payload).filter((x, i, arr) => arr.indexOf(x) !== i)).toEqual([]);
        expect(textosPayload(edits[1].payload)).not.toContain("Bote **");
        expect(textosPayload(edits[1].payload)).toContain("⏰");
    });

    test("el podio prevé el reparto con el bote actual y no pinta guiones en inscripción, directo ni cancelado", async () => {
        const ahora = Date.now();
        const g = nuevaGuild();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora,
        ).torneo;
        ["Ana", "Luis", "Marta"].forEach((nombre) => torneos.inscribir(t.id, usuario(nombre, 1000), ahora));
        const abierto = vistaTorneo(torneos.obtener(t.id));
        expect(abierto.filas.map((f) => f.premio)).toEqual([150, 90, 60]);
        expect(abierto.filas.every((f) => f.neto === null)).toBe(true);
        const svgAbierto = torneoDibujo.dibujarEscena(abierto);
        for (const premio of ["150", "90", "60"]) expect(svgAbierto).toContain(`>${premio}</text>`);
        expect(svgAbierto).not.toContain("—");

        const g2 = nuevaGuild();
        const t2 = torneos.crear(
            { guildId: g2, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora - 20 * 60000,
        ).torneo;
        ["Ana", "Luis", "Marta", "Leo", "Eva", "Pablo"].forEach((nombre, i) => {
            const id = usuario(nombre, 1000);
            torneos.inscribir(t2.id, id, ahora - 15 * 60000);
            db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
                id,
                new Date(ahora - 5 * 60000).toISOString(),
                600 - i * 100,
            );
        });
        torneos.avanzar(t2.id, t2.empieza);
        const directo = vistaTorneo(torneos.obtener(t2.id));
        expect(directo.filas.map((f) => f.premio)).toEqual([300, 180, 120]);
        const svgDirecto = torneoDibujo.dibujarEscena(directo);
        expect(svgDirecto).toContain(">300</text>");
        expect(svgDirecto).toContain(">180</text>");
        expect(svgDirecto).toContain(">120</text>");
        expect(svgDirecto).not.toContain("—");

        const g3 = nuevaGuild();
        const t3 = torneos.crear(
            { guildId: g3, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 1, horas: 1, channelId: "c-tor" },
            ahora - 5 * 60000,
        ).torneo;
        torneos.inscribir(t3.id, usuario("Sola", 1000), ahora - 5 * 60000);
        torneos.avanzar(t3.id, t3.empieza);
        const cancelado = vistaTorneo(torneos.obtener(t3.id));
        expect(cancelado.filas).toEqual([]);
        const svgCancelado = torneoDibujo.dibujarEscena(cancelado);
        expect(svgCancelado).not.toContain("—");
        expect(svgCancelado).toContain('fill="#f2c22d"');
        expect(svgCancelado).toContain('fill="#c9ced3"');
        expect(svgCancelado).toContain('fill="#cd8a4f"');
        for (const numero of ["1", "2", "3"]) expect(svgCancelado).toContain(`>${numero}</text>`);
        expect(svgCancelado).toContain("cancelado");

        // Un torneo recién publicado, sin inscritos, también enseña los tres escalones con su número y nada más.
        const g0 = nuevaGuild();
        const t0 = torneos.crear(
            { guildId: g0, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora,
        ).torneo;
        const recien = vistaTorneo(torneos.obtener(t0.id));
        expect(recien.filas).toEqual([]);
        const svgRecien = torneoDibujo.dibujarEscena(recien);
        expect(svgRecien).toContain('fill="#f2c22d"');
        expect(svgRecien).toContain('fill="#c9ced3"');
        expect(svgRecien).toContain('fill="#cd8a4f"');
        for (const numero of ["1", "2", "3"]) expect(svgRecien).toContain(`>${numero}</text>`);
        expect(svgRecien).not.toContain("—");
        expect(svgRecien).not.toContain("Jugador");

        // Con dos inscritos el reparto previsto usa la misma proporción que el pago real (50/30).
        const g4 = nuevaGuild();
        const t4 = torneos.crear(
            { guildId: g4, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora,
        ).torneo;
        ["Ana", "Luis"].forEach((nombre) => torneos.inscribir(t4.id, usuario(nombre, 1000), ahora));
        expect(vistaTorneo(torneos.obtener(t4.id)).filas.map((f) => f.premio)).toEqual([125, 75]);
    });

    test("el horario con fecha y marcas relativas va siempre en el texto, con imagen o sin ella", () => {
        const g = nuevaGuild();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            Date.now(),
        ).torneo;
        for (const conImagen of [true, false]) {
            const cuerpo = texto(mensajeTorneo(torneos.obtener(t.id), { conImagen }));
            expect(cuerpo).toContain("⏰");
            expect(cuerpo).toMatch(/<t:\d+:f>/);
            expect(cuerpo).toMatch(/<t:\d+:[Rr]>/);
        }
    });

    test("la primera publicación de mesa y torneo usa el texto de respaldo correcto sin duplicar la imagen", async () => {
        const g = nuevaGuild();
        const ana = usuario("Ana", 5000);
        const i = interaccion(ana, {
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-poker",
            fields: { getTextInputValue: () => "2000" },
        });
        await pokerCmd.handleModal(null, i);
        const publico = i.reply.mock.calls[0][0];
        expect(publico.flags & FLAG_V2).toBe(FLAG_V2);
        expect(tienePng(publico)).toBe(true);
        expect(texto(publico)).not.toContain(`<@${ana}>`);
        expect(texto(publico)).not.toContain("2.000 fichas");
        expect(mesas.activa(g)).toMatchObject({ channelId: "c-poker" });

        const g2 = nuevaGuild();
        const t = torneos.crear(
            { guildId: g2, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            Date.now(),
        ).torneo;
        const { canal, envios } = canalFalso();
        canal.id = "c-tor";
        const client = clienteFalso(canal, g2);
        await enviosTorneos.publicar(client, t);
        const envio = envios.at(-1);
        expect(envio.flags & FLAG_V2).toBe(FLAG_V2);
        expect(tienePng(envio)).toBe(true);
        expect(texto(envio)).toContain("⏰");
        expect(texto(envio)).not.toContain("💰 Bote **");
        expect(torneos.obtener(t.id).messageId).toBeTruthy();
    });

    test("sin nombre en usuarios se pinta «Jugador» en vez del id numérico", () => {
        const id = "700000000000000001";
        dinero.asegurarCuenta(id);
        db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(5000, id);
        const mesa = mesas.abrir({ guildId: nuevaGuild(), channelId: "c-poker", userId: id, compra: 2000 }).mesa;
        const vista = vistaMesa(mesa);
        expect(vista.asientos[0].nombre).toBe("Jugador");
        const svg = pokerDibujo.dibujarMesa(vista);
        expect(svg).toContain(">Jugador</text>");
        expect(svg).not.toContain(id);

        const g = nuevaGuild();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            Date.now(),
        ).torneo;
        torneos.inscribir(t.id, id);
        const vistaTorneoNombre = vistaTorneo(torneos.obtener(t.id));
        expect(vistaTorneoNombre.filas[0].nombre).toBe("Jugador");
        const svgTorneo = torneoDibujo.dibujarEscena(vistaTorneoNombre);
        expect(svgTorneo).toContain(">Jugador</text>");
        expect(svgTorneo).not.toContain(id);
    });

    test("si falla el dibujo del torneo, se pinta el texto con bote y horario y se paga igual", async () => {
        const g = nuevaGuild();
        const ahora = Date.now();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora - 2 * 3600000,
        ).torneo;
        const ids3 = ["Ana", "Luis", "Marta"].map((nombre) => usuario(nombre, 1000));
        [900, 500, 200].forEach((resultado, i) => {
            torneos.inscribir(t.id, ids3[i], ahora - 2 * 3600000 + 60000);
            db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
                ids3[i],
                new Date(t.empieza + 20 * 60000).toISOString(),
                resultado,
            );
        });
        torneos.guardarMensaje(t.id, "c-tor", "m-tor");
        torneoDibujo.renderizarEscena.mockRejectedValue(new Error("sin dibujo"));
        const { canal, edits, envios } = canalFalso();
        const client = clienteFalso(canal, g);
        await enviosTorneos.revisar(client, t.empieza);
        await enviosTorneos.revisar(client, t.termina);
        expect(torneos.obtener(t.id).estado).toBe("terminado");
        expect(edits.length).toBeGreaterThanOrEqual(2);
        for (const { payload } of edits) {
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.files).toBeUndefined();
        }
        const final = textosPayload(edits.at(-1).payload);
        expect(final).toContain("Bote **300**");
        expect(final).toContain("⏰");
        expect(final).toContain("🥇");
        const premios = torneos.inscritos(t.id).map((i) => i.premio);
        expect(premios).toEqual([150, 90, 60]);
        ids3.forEach((id, i) => {
            expect(efectivo(id)).toBe(900 + premios[i] - impuestoDe(g, premios[i]));
        });
        const vistaFinal = vistaTorneo(torneos.obtener(t.id));
        expect(vistaFinal.filas.map((f) => f.premio)).toEqual(premios.slice(0, 3));
        expect(torneoDibujo.dibujarEscena(vistaFinal)).toContain(">150</text>");
        expect(envios.some((p) => /Ha terminado el torneo/.test(p.content || ""))).toBe(true);
    });

    test("si Discord no responde al editar el torneo, termina y paga los premios igual", async () => {
        const g = nuevaGuild();
        const ahora = Date.now();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora - 2 * 3600000,
        ).torneo;
        const ids2 = ["Ana", "Luis"].map((nombre) => usuario(nombre, 1000));
        torneos.inscribir(t.id, ids2[0], t.empieza - 60000);
        torneos.inscribir(t.id, ids2[1], t.empieza - 60000);
        db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, 400, '{}')").run(
            ids2[0],
            new Date(t.empieza + 60000).toISOString(),
        );
        torneos.guardarMensaje(t.id, "c-tor", "m-tor");
        const { canal } = canalFalso({ fallarEdicion: true });
        const client = clienteFalso(canal, g);
        await enviosTorneos.revisar(client, t.empieza);
        await enviosTorneos.revisar(client, t.termina);
        const final = torneos.obtener(t.id);
        expect(final.estado).toBe("terminado");
        const [a, b] = torneos.inscritos(t.id);
        expect(a.premio + b.premio).toBe(200);
        expect(efectivo(ids2[0]) + efectivo(ids2[1])).toBe(
            2000 - 200 + a.premio - impuestoDe(g, a.premio) + b.premio - impuestoDe(g, b.premio),
        );
    });

    test("un mensaje antiguo en embed del torneo pasa a V2 desde el botón y desde el cron", async () => {
        const g = nuevaGuild();
        const ahora = Date.now();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora,
        ).torneo;
        torneos.guardarMensaje(t.id, "c-tor", "m-old-tor");
        const ana = usuario("Ana", 1000);
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const boton = interaccion(ana, { customId: `torneo_inscribir_${t.id}`, guildId: g, channelId: "c-tor" });
        await torneoCmd.handleButton(client, boton);
        expect(boton.reply.mock.calls[0][0].content).toMatch(/Inscrito/);
        expect(edits).toHaveLength(1);
        expect(edits[0].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits[0].payload.content).toBeNull();
        expect(edits[0].payload.embeds).toEqual([]);
        expect(edits[0].payload.attachments).toEqual([]);
        expect(tienePng(edits[0].payload)).toBe(true);
        // Pulsar otra vez no cobra dos veces.
        const repetido = interaccion(ana, { customId: `torneo_inscribir_${t.id}`, guildId: g, channelId: "c-tor" });
        await torneoCmd.handleButton(client, repetido);
        expect(repetido.reply.mock.calls[0][0].content).toMatch(/Ya estás inscrito/);
        expect(efectivo(ana)).toBe(900);

        // Cron sobre otro torneo con mensaje viejo: también pasa a V2 sin content ni embeds.
        const g2 = nuevaGuild();
        const t2 = torneos.crear(
            { guildId: g2, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-tor" },
            ahora - 20 * 60000,
        ).torneo;
        ["Ana", "Luis"].forEach((nombre) => torneos.inscribir(t2.id, usuario(nombre, 1000), ahora - 15 * 60000));
        torneos.guardarMensaje(t2.id, "c-tor", "m-old-tor-2");
        const { canal: canal2, edits: edits2 } = canalFalso();
        const client2 = clienteFalso(canal2, g2);
        await enviosTorneos.revisar(client2, ahora);
        expect(edits2).toHaveLength(1);
        expect(edits2[0].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits2[0].payload.content).toBeNull();
        expect(edits2[0].payload.embeds).toEqual([]);
        expect(edits2[0].payload.attachments).toEqual([]);
        expect(tienePng(edits2[0].payload)).toBe(true);
    });

    test("desde la vista privada del torneo sale en V2 con su escena y respeta los límites", async () => {
        const g = nuevaGuild();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "todos", inscripcion: 100, empiezaEnMin: 10, horas: 1 },
            Date.now(),
        ).torneo;
        torneos.inscribir(t.id, usuario("Ana con un nombre bastante largo", 1000));
        const i = interaccion("u-torneo", { guildId: g, channelId: "c-tor" });
        await torneoCmd.run(null, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(payload.files[0].name).toBe("torneo.png");
        expect(titulo(payload)).toMatch(/^🏆 Torneo de casino #/);
        const vista = vistaTorneo(torneos.obtener(t.id));
        expect(vista.titulo).toBe("TORNEO DE TODOS LOS JUEGOS");
        const limits = contarLimites(
            conImagen(mensajeTorneo(torneos.obtener(t.id), { conImagen: true }), Buffer.from([0x89]), { nombre: "torneo.png" }),
        );
        expect(limits.componentes).toBeLessThanOrEqual(40);
        expect(limits.caracteres).toBeLessThanOrEqual(4000);
        const pablo = usuario("Pablo", 5000);
        const mesa = mesas.abrir({ guildId: g, channelId: "c-p", userId: pablo, compra: 2000 }).mesa;
        expect(contarLimites(mensajeMesa(mesa)).componentes).toBeLessThanOrEqual(40);
        expect(contarLimites(mensajeMesa(mesa)).caracteres).toBeLessThanOrEqual(4000);
    });
});
