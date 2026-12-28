// 🎱🏇 Bingo y carreras dibujados (#1018): panel V2 con escena, el cartón solo para su dueño, redibujado cada
// 5 bolas conservando el adjunto, si falla el dibujo o Discord se juega y se paga igual, doble clic y permisos, y
// edición de mensajes antiguos en embed tanto desde botones como desde el cron.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const impuestos = require("../src/systems/impuestos");
const guildSettings = require("../src/systems/guildSettings");
const bingo = require("../src/systems/bingo");
const carreras = require("../src/systems/carreras");
const enviosBingo = require("../src/discord/envios/bingo");
const enviosCarreras = require("../src/discord/envios/carreras");
const bingoCmd = require("../src/commands/juegos/bingo");
const carrerasCmd = require("../src/commands/juegos/carreras");
const bingoDibujo = require("../src/paneles/bingoDibujo");
const carreraDibujo = require("../src/paneles/carreraDibujo");
const { mensajeCarton, cartonTexto, mensajeSala } = require("../src/paneles/bingo");
const { mensajeCarrera, vistaEscena, fotogramas } = require("../src/paneles/carrera");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, children, botones, ids } = require("./helpers/v2");

const SALIDA = Date.UTC(2026, 9, 28, 12, 15);
const fijo = (v) => () => v;
let n = 0;

const nuevoGuild = () => `g-salas-dib-${++n}`;
const usuario = (efectivo = 1000) => {
    const id = `salas-dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const efectivo = (id) => dinero.cuenta(id).efectivo;
const impuestoDe = (guildId, premio) => impuestos.calcularImpuesto(guildId, "casino", premio)?.impuesto || 0;

function jsonPayload(payload) {
    return JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
}

function nombreDeAdjunto(payload) {
    return payload.files?.[0]?.name || payload.files?.[0]?.attachment?.name || null;
}

function nombreDeGaleria(payload) {
    const j = jsonPayload(payload);
    let nombre = null;
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return;
        if (Array.isArray(c)) return c.forEach(recorrer);
        if (c.type === 12) for (const item of c.items || []) if (typeof item?.media?.url === "string") nombre = item.media.url;
        for (const h of Array.isArray(c.components) ? c.components : []) recorrer(h);
    };
    recorrer(j.components);
    return nombre?.startsWith("attachment://") ? nombre.slice("attachment://".length) : null;
}

function mensajeFalso(adjunto, { attachmentId = false } = {}) {
    if (!adjunto) return { id: "m-editado", components: [] };
    const media = attachmentId
        ? { url: `attachment://${adjunto.filename}`, attachment_id: adjunto.id }
        : { url: `https://cdn.discordapp.com/attachments/987/${adjunto.id}/${adjunto.filename}` };
    return {
        id: "m-editado",
        components: [{ type: 17, components: [{ type: 12, items: [{ media }] }] }],
    };
}

/** Canal falso que valida como Discord las galerías V2: sin fichero nuevo exige `attachments: [{ id, filename }]`. */
function canalFalso(opciones = {}) {
    const edits = [];
    const envios = [];
    let adjunto = null;
    let sinId = Boolean(opciones.sinIdPrimera);
    let fallarTexto = Boolean(opciones.fallarPrimerTexto);
    const devolver = () => {
        if (sinId) {
            sinId = false;
            return { id: "m-editado", components: [] };
        }
        return mensajeFalso(adjunto, opciones);
    };
    const canal = {
        send: jest.fn(async (payload) => {
            envios.push(payload);
            const nombre = nombreDeAdjunto(payload);
            if (nombre) adjunto = { id: String(100000 + ++n), filename: nombre };
            return { id: `m-${++n}` };
        }),
        messages: {
            edit: jest.fn(async (id, payload) => {
                const nombre = nombreDeAdjunto(payload);
                if (nombre) {
                    adjunto = { id: String(100000 + ++n), filename: nombre };
                    edits.push({ id, payload });
                    return devolver();
                }
                const referenciado = nombreDeGaleria(payload);
                if (referenciado) {
                    if (fallarTexto) {
                        fallarTexto = false;
                        throw new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND");
                    }
                    const lista = Array.isArray(payload.attachments) ? payload.attachments : [];
                    const valido =
                        Boolean(adjunto) &&
                        lista.some(
                            (a) =>
                                a &&
                                typeof a === "object" &&
                                typeof a.id === "string" &&
                                typeof a.filename === "string" &&
                                a.filename === referenciado &&
                                a.id === adjunto.id,
                        );
                    if (!valido) throw new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND");
                }
                edits.push({ id, payload });
                return devolver();
            }),
        },
    };
    return { canal, edits, envios };
}

function clienteFalso(canal, guildId) {
    return {
        channels: { fetch: jest.fn(async () => canal) },
        guilds: { cache: new Map(guildId ? [[guildId, {}]] : []) },
    };
}

function interaccion(userId, extra = {}) {
    const i = {
        guildId: extra.guildId,
        channelId: extra.channelId || "c-sala",
        user: { id: userId, username: userId, tag: userId },
        message: { id: "m-panel", interaction: { user: { id: userId } } },
        fields: { getTextInputValue: () => "100" },
        reply: jest.fn(async () => ({ resource: { message: { id: `msg-${++n}` } } })),
        fetchReply: jest.fn(async () => ({ id: extra.messageId || `msg-${++n}` })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
    i.options = i.options || { getString: () => null };
    return i;
}

const tienePng = (p) => Buffer.isBuffer(p.files?.[0]?.attachment) && p.files[0].attachment[0] === 0x89;
const galeria = (p) => children(p).find((c) => c.type === 12);
const textosPayload = (p) => {
    const j = JSON.parse(JSON.stringify(p, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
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

function expectLegible(svg) {
    const tamanos = [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(tamanos.length).toBeGreaterThan(0);
    expect(Math.min(...tamanos)).toBeGreaterThanOrEqual(22);
    expect(svg).not.toMatch(/<text[^>]*opacity=/);
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
}

function azarContinuo(semilla = 1) {
    let s = semilla;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function salaConJugadores({ guildId = nuevoGuild(), jugadores = 2, entrada = 100 } = {}) {
    guildSettings.setSetting(guildId, "bingo.entrada", entrada);
    const idsUsuarios = Array.from({ length: jugadores }, () => usuario(1000));
    const azar = azarContinuo(++n);
    const partida = bingo.abrir({ guildId, channelId: "c-bin", userId: idsUsuarios[0] }, { azar }).partida;
    for (const u of idsUsuarios.slice(1)) bingo.entrar(partida.id, u, { azar });
    bingo.guardarMensaje(partida.id, "m-bin");
    return { guildId, partida: bingo.obtener(partida.id), usuarios: idsUsuarios };
}

beforeEach(() => {
    db.prepare("DELETE FROM carrera_apuestas").run();
    db.prepare("DELETE FROM carreras").run();
    db.prepare("DELETE FROM bingo_jugadores").run();
    db.prepare("DELETE FROM bingo_partidas").run();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("bingo dibujado", () => {
    test("el mensaje público enseña bolas y bote sin cartón, y el cartón solo lo ve su dueño", async () => {
        const g = nuevoGuild();
        const [u1, u2, u3] = [usuario(1000), usuario(1000), usuario(1000)];
        guildSettings.setSetting(g, "bingo.entrada", 200);
        const abrir = interaccion(u1, { guildId: g, channelId: "c-bin", messageId: "m-bingo-publico" });
        await bingoCmd.run({}, abrir);
        const publico = abrir.reply.mock.calls[0][0];
        expect(publico.flags & FLAG_V2).toBe(FLAG_V2);
        expect(tienePng(publico)).toBe(true);
        expect(publico.files[0].name).toBe("bingo.png");
        expect(galeria(publico).items[0].media.url).toBe("attachment://bingo.png");
        expect(texto(publico)).toContain("Bote **200**");
        expect(textosPayload(publico)).not.toContain("Tu cartón");
        expect(textosPayload(publico)).not.toContain("[★]");
        const p = bingo.activa(g);
        const [j1] = bingo.jugadores(p.id);
        expect(textosPayload(publico)).not.toContain(cartonTexto(j1.carton));

        const { canal } = canalFalso();
        const client = clienteFalso(canal, g);
        const entrar = interaccion(u2, { customId: `bingo_entrar_${p.id}`, guildId: g, channelId: "c-bin" });
        await bingoCmd.handleButton(client, entrar);
        expect(entrar.reply.mock.calls[0][0].content).toMatch(/Dentro/);
        const [, j2] = bingo.jugadores(p.id);
        expect(j2.carton).not.toEqual(j1.carton);

        const carton1 = interaccion(u1, { customId: `bingo_carton_${p.id}`, guildId: g });
        await bingoCmd.handleButton(client, carton1);
        const ver1 = carton1.reply.mock.calls[0][0];
        expect(ver1.flags & FLAG_V2).toBe(FLAG_V2);
        expect(ver1.flags & 64).toBe(64); // Ephemeral
        expect(ver1.files[0].name).toBe("bingo-carton.png");
        expect(textosPayload(ver1)).not.toContain(cartonTexto(j1.carton));
        expect(textosPayload(ver1)).not.toContain("[★]");

        const carton2 = interaccion(u2, { customId: `bingo_carton_${p.id}`, guildId: g });
        await bingoCmd.handleButton(client, carton2);
        const ver2 = carton2.reply.mock.calls[0][0];
        expect(textosPayload(ver2)).not.toContain(cartonTexto(j2.carton));
        expect(textosPayload(ver2)).not.toContain(cartonTexto(j1.carton));
        expect(ver2.files[0].name).toBe("bingo-carton.png");

        const cartonAjeno = interaccion(u3, { customId: `bingo_carton_${p.id}`, guildId: g });
        await bingoCmd.handleButton(client, cartonAjeno);
        const rechazo = cartonAjeno.reply.mock.calls[0][0];
        expect(rechazo.flags & 64).toBe(64);
        expect(rechazo.content).toMatch(/No estás en esta sala/);
        expect(rechazo.files).toBeUndefined();
    });

    test("el canto redibuja cada 5 bolas y al acabar y entre medias conserva el adjunto", async () => {
        const { guildId: g, partida } = salaConJugadores();
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        await enviosBingo.arrancar(client, partida.id, { azar: fijo(0.37), pausaMs: 0, esperarCanto: true });
        const final = bingo.obtener(partida.id);
        const bola = final.bola_ganadora;
        expect(final.estado).toBe("terminada");
        expect(edits).toHaveLength(bola + 2);
        const inicial = edits[0].payload;
        expect(inicial.flags & FLAG_V2).toBe(FLAG_V2);
        expect(tienePng(inicial)).toBe(true);
        for (let b = 1; b <= bola; b++) {
            const payload = edits[b].payload;
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(galeria(payload)?.items?.[0]?.media?.url).toBe("attachment://bingo.png");
            if (b % 5 === 0) {
                expect(tienePng(payload)).toBe(true);
                expect(payload.attachments).toEqual([]);
            } else {
                expect(payload.files).toBeUndefined();
                expect(payload.attachments).toEqual([{ id: expect.any(String), filename: "bingo.png" }]);
            }
        }
        const finalPayload = edits.at(-1).payload;
        expect(tienePng(finalPayload)).toBe(true);
        expect(textosPayload(finalPayload)).toContain("¡BINGO!");
    });

    test("si falla la edición de solo texto, vuelve a subir la imagen en vez de atascarse", async () => {
        const { guildId: g, partida } = salaConJugadores();
        const { canal, edits } = canalFalso({ fallarPrimerTexto: true });
        const client = clienteFalso(canal, g);
        await enviosBingo.arrancar(client, partida.id, { azar: fijo(0.37), pausaMs: 0, esperarCanto: true });
        expect(edits[0].payload.files).toHaveLength(1);
        expect(edits[1].payload.files).toHaveLength(1);
        expect(edits[2].payload.files).toBeUndefined();
        expect(edits[2].payload.attachments).toEqual([{ id: expect.any(String), filename: "bingo.png" }]);
        expect(bingo.obtener(partida.id).estado).toBe("terminada");
    });

    test("si no se sabe el id del adjunto, vuelve a subir la imagen y toma el id del attachment_id", async () => {
        const { guildId: g, partida } = salaConJugadores();
        const { canal, edits } = canalFalso({ sinIdPrimera: true, attachmentId: true });
        const client = clienteFalso(canal, g);
        await enviosBingo.arrancar(client, partida.id, { azar: fijo(0.37), pausaMs: 0, esperarCanto: true });
        expect(edits[0].payload.files).toHaveLength(1);
        expect(edits[1].payload.files).toHaveLength(1);
        expect(edits[2].payload.files).toBeUndefined();
        expect(edits[2].payload.attachments).toEqual([{ id: expect.any(String), filename: "bingo.png" }]);
        expect(bingo.obtener(partida.id).estado).toBe("terminada");
    });

    test("el canto mantiene el ritmo de PAUSA_MS (3 segundos) entre bolas", async () => {
        const { guildId: g, partida } = salaConJugadores();
        const { canal } = canalFalso();
        const client = clienteFalso(canal, g);
        jest.spyOn(bingoDibujo, "renderizarSala").mockResolvedValue(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
        const llamadas = [];
        jest.spyOn(global, "setTimeout").mockImplementation((fn, ms) => {
            llamadas.push(ms);
            fn();
            return 0;
        });
        await enviosBingo.arrancar(client, partida.id, { azar: fijo(0.37), esperarCanto: true });
        const final = bingo.obtener(partida.id);
        expect(final.estado).toBe("terminada");
        expect(llamadas.filter((ms) => ms === 3000)).toHaveLength(final.bola_ganadora);
    });

    test("si falla el dibujo, el bingo se juega, se paga y se anuncia igual una sola vez", async () => {
        const g = nuevoGuild();
        const u1 = usuario(1000);
        const u2 = usuario(1000);
        guildSettings.setSetting(g, "bingo.entrada", 100);
        jest.spyOn(bingoDibujo, "renderizarSala").mockRejectedValue(new Error("sin dibujo"));
        jest.spyOn(bingoDibujo, "renderizarCarton").mockRejectedValue(new Error("sin dibujo"));
        const abrir = interaccion(u1, { guildId: g, channelId: "c-bin", messageId: "m-fallo-bingo" });
        await bingoCmd.run({}, abrir);
        const publico = abrir.reply.mock.calls[0][0];
        expect(publico.flags & FLAG_V2).toBe(FLAG_V2);
        expect(publico.files).toBeUndefined();
        const idSala = bingo.activa(g).id;
        bingo.entrar(idSala, u2, { azar: fijo(0.41) });
        const { canal, edits, envios } = canalFalso();
        const client = clienteFalso(canal, g);
        const cartonFallo = interaccion(u1, { customId: `bingo_carton_${idSala}`, guildId: g });
        await bingoCmd.handleButton(client, cartonFallo);
        const verCartonFallo = cartonFallo.reply.mock.calls[0][0];
        expect(verCartonFallo.files).toBeUndefined();
        expect(verCartonFallo.flags & FLAG_V2).toBe(FLAG_V2);
        expect(textosPayload(verCartonFallo)).toContain("[★]");
        const cartonU1 = bingo.jugadores(idSala).find((j) => j.userId === u1).carton;
        expect(textosPayload(verCartonFallo)).toContain(cartonTexto(cartonU1));
        await enviosBingo.arrancar(client, idSala, { azar: fijo(0.37), pausaMs: 0, esperarCanto: true });
        const final = bingo.obtener(idSala);
        expect(final.estado).toBe("terminada");
        const ganadores = bingo.jugadores(final.id).filter((j) => j.premio > 0);
        expect(ganadores.length).toBeGreaterThan(0);
        for (const gan of ganadores) {
            expect(efectivo(gan.userId)).toBe(900 + gan.premio - impuestoDe(g, gan.premio));
        }
        expect(edits.every(({ payload }) => (payload.flags & FLAG_V2) === FLAG_V2 && !payload.files && payload.embeds.length === 0)).toBe(
            true,
        );
        expect(envios.some((p) => /¡Bingo!/.test(p.content || ""))).toBe(true);
        expect(bingo.terminar(final.id)).toBeNull();
    });

    test("si Discord falla al subir o editar la imagen, se reapunta sin imagen y el canto sigue", async () => {
        const { guildId: g, partida } = salaConJugadores();
        const { canal, edits } = canalFalso();
        let fallos = 1;
        canal.messages.edit.mockImplementation(async (id, payload) => {
            if (payload.files && fallos > 0) {
                fallos--;
                throw new Error("Discord rechaza adjuntos");
            }
            edits.push({ id, payload });
        });
        jest.spyOn(bingoDibujo, "renderizarSala").mockResolvedValue(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
        const client = clienteFalso(canal, g);
        await enviosBingo.arrancar(client, partida.id, { azar: fijo(0.37), pausaMs: 0, esperarCanto: true });
        const final = bingo.obtener(partida.id);
        expect(final.estado).toBe("terminada");
        expect(edits[0].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits.at(-1).payload.files).toHaveLength(1);
    });

    test("pulsar dos veces seguidas no cobra dos veces y otra persona no puede empezar la sala ajena", async () => {
        const g = nuevoGuild();
        guildSettings.setSetting(g, "bingo.entrada", 100);
        const u1 = usuario(1000);
        const u2 = usuario(1000);
        const partida = bingo.abrir({ guildId: g, channelId: "c-bin", userId: u1 }, { azar: fijo(0.37) }).partida;
        bingo.guardarMensaje(partida.id, "m-bin");
        const { canal } = canalFalso();
        const client = clienteFalso(canal, g);
        const entrar = () => interaccion(u2, { customId: `bingo_entrar_${partida.id}`, guildId: g, channelId: "c-bin" });
        const a = entrar();
        await bingoCmd.handleButton(client, a);
        const b = entrar();
        await bingoCmd.handleButton(client, b);
        expect(a.reply.mock.calls[0][0].content).toMatch(/Dentro/);
        expect(b.reply.mock.calls[0][0].content).toMatch(/Ya estás dentro/);
        expect(efectivo(u2)).toBe(900);
        expect(bingo.jugadores(partida.id)).toHaveLength(2);

        const otro = interaccion(u2, { customId: `bingo_empezar_${partida.id}`, guildId: g, channelId: "c-bin" });
        await bingoCmd.handleButton(client, otro);
        expect(otro.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
        expect(bingo.obtener(partida.id).estado).toBe("esperando");
        expect(otro.reply.mock.calls[0][0].content).not.toContain("Dentro");
        expect(efectivo(u2)).toBe(900);
    });

    test("un mensaje antiguo en embed de bingo pasa a V2 al editarlo desde un botón y desde el cron", async () => {
        const { guildId: g, partida } = salaConJugadores({ jugadores: 2 });
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        const u3 = usuario(1000);
        const entrar = interaccion(u3, { customId: `bingo_entrar_${partida.id}`, guildId: g, channelId: "c-bin" });
        await bingoCmd.handleButton(client, entrar);
        expect(edits).toHaveLength(1);
        expect(edits[0].payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(edits[0].payload.content).toBeNull();
        expect(edits[0].payload.embeds).toEqual([]);
        expect(edits[0].payload.attachments).toEqual([]);
        expect(tienePng(edits[0].payload)).toBe(true);

        const g2 = nuevoGuild();
        const { partida: p2 } = salaConJugadores({ guildId: g2, jugadores: 2 });
        const { canal: canal2, edits: edits2 } = canalFalso();
        const client2 = clienteFalso(canal2, g2);
        await enviosBingo.revisar(client2, p2.cierra_espera, { pausaMs: 0, esperarCanto: true, azar: fijo(0.37) });
        expect(edits2.length).toBeGreaterThan(0);
        for (const { payload } of edits2) {
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.content).toBeNull();
            expect(payload.embeds).toEqual([]);
        }
        expect(edits2[0].payload.attachments).toEqual([]);
        expect(tienePng(edits2[0].payload)).toBe(true);
        expect(bingo.obtener(p2.id).estado).toBe("terminada");
    });
});

describe("carreras dibujadas", () => {
    function prepararCarrera(g, { canalId = "c-car" } = {}) {
        guildSettings.setSetting(g, "carreras.canal", canalId);
        const salida = Math.floor(Date.now() / 900000) * 900000 + 900000;
        const c = carreras.asegurarAbierta(g, canalId, { ahora: salida - 6 * 60000, azar: fijo(0.99) }).carrera;
        carreras.guardarMensaje(c.id, "m-car");
        return { c, salida };
    }

    test("la carrera sale en V2 con la pista de seis caballos, sus cuotas y los botones que abren el formulario", async () => {
        const g = nuevoGuild();
        const { canal, envios } = canalFalso();
        const client = clienteFalso(canal, g);
        guildSettings.setSetting(g, "carreras.canal", "c-car");
        await enviosCarreras.revisar(client, Date.now(), { azar: fijo(0.99) });
        const enviado = envios[0];
        expect(enviado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(enviado.files[0].name).toBe("carreras.png");
        expect(galeria(enviado).items[0].media.url).toBe("attachment://carreras.png");
        const cuerpo = texto(enviado);
        for (const caballo of carreras.CABALLOS) expect(cuerpo).toContain(caballo.nombre);
        expect(cuerpo).toContain("×");
        expect(botones(enviado).map((b) => b.custom_id)).toEqual(
            carreras.CABALLOS.map((_, i) => `carrera_apostar_${carreras.abierta(g).id}_${i}`),
        );

        const abrir = interaccion("u-modal", { customId: `carrera_apostar_${carreras.abierta(g).id}_2` });
        await carrerasCmd.handleButton(client, abrir);
        expect(abrir.showModal).toHaveBeenCalledTimes(1);
        expect(abrir.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`carrera_modal_${carreras.abierta(g).id}_2`);
    });

    test("al resolverse se animan 5 fotogramas con imagen, se destaca el ganador y se paga una sola vez", async () => {
        const g = nuevoGuild();
        const { c } = prepararCarrera(g);
        const uGana = usuario(1000);
        const uPierde = usuario(1000);
        carreras.apostar(c.id, uGana, 0, 100, c.empieza - 60000);
        carreras.apostar(c.id, uPierde, 1, 100, c.empieza - 60000);
        const { canal, edits, envios } = canalFalso();
        const client = clienteFalso(canal, g);
        const spyDibujo = jest.spyOn(carreraDibujo, "renderizarEscena");
        const azar = (() => {
            const valores = [0, ...Array(30).fill(0.99)];
            let k = 0;
            return () => valores[k++] ?? 0.99;
        })();
        await enviosCarreras.revisar(client, c.empieza, { azar, pausaMs: 0 });
        const final = carreras.obtener(c.id);
        expect(final.estado).toBe("resuelta");
        expect(final.ganador).toBe(0);
        expect(edits).toHaveLength(6);
        const frames = fotogramas(final.ganador, 6, fijo(0.99));
        expect(vistaEscena(final, frames[0]).ganador).toBeNull();
        expect(vistaEscena(final).ganador).toBe(0);
        expect(edits.slice(0, 5).every(({ payload }) => tienePng(payload))).toBe(true);
        expect(edits.slice(0, 5).every(({ payload }) => !textosPayload(payload).includes("Ha ganado"))).toBe(true);
        expect(edits.slice(0, 5).every(({ payload }) => !textosPayload(payload).includes("¡Ya corren!"))).toBe(true);
        const vistas = spyDibujo.mock.calls.slice(0, 6).map(([vista]) => vista);
        expect(vistas.slice(0, 5).every((v) => v.ganador === null)).toBe(true);
        expect(vistas[5].ganador).toBe(final.ganador);
        expect(vistas[5].posiciones).toEqual(frames.at(-1));
        const ultimo = edits.at(-1).payload;
        expect(tienePng(ultimo)).toBe(true);
        expect(textosPayload(ultimo)).toContain("Ha ganado");
        expect(textosPayload(ultimo)).toContain("Cobran:");
        expect(textosPayload(ultimo)).toContain(uGana);
        expect(textosPayload(ultimo)).not.toContain(uPierde);
        const premio = Math.floor(100 * final.corredores[0].cuota);
        expect(efectivo(uGana)).toBe(900 + premio - impuestoDe(g, premio));
        expect(efectivo(uPierde)).toBe(900);
        expect(envios.some((p) => /Carrera #\d+\*\*: gana/.test(p.content || ""))).toBe(true);
        const pagado = efectivo(uGana);
        await enviosCarreras.revisar(client, c.empieza, { azar, pausaMs: 0 });
        expect(edits).toHaveLength(6);
        expect(efectivo(uGana)).toBe(pagado);
    });

    test("si falla el dibujo, la carrera se resuelve, paga y anuncia igual", async () => {
        const g = nuevoGuild();
        const { c } = prepararCarrera(g);
        const uGana = usuario(1000);
        carreras.apostar(c.id, uGana, 0, 100, c.empieza - 60000);
        jest.spyOn(carreraDibujo, "renderizarEscena").mockRejectedValue(new Error("sin dibujo"));
        const { canal, edits, envios } = canalFalso();
        const client = clienteFalso(canal, g);
        const azar = fijo(0);
        await enviosCarreras.revisar(client, c.empieza, { azar, pausaMs: 0 });
        const final = carreras.obtener(c.id);
        expect(final.estado).toBe("resuelta");
        expect(edits).toHaveLength(6);
        expect(edits.every(({ payload }) => (payload.flags & FLAG_V2) === FLAG_V2 && !payload.files)).toBe(true);
        expect(textosPayload(edits[0].payload)).toContain("¡Ya corren!");
        expect(textosPayload(edits[0].payload)).toContain("Relámpago");
        const premio = Math.floor(100 * final.corredores[final.ganador].cuota);
        expect(efectivo(uGana)).toBe(900 + premio - impuestoDe(g, premio));
        expect(envios.some((p) => /Carrera #\d+\*\*: gana/.test(p.content || ""))).toBe(true);
    });

    test("si Discord no responde al editar la carrera, se resuelve y se paga igual", async () => {
        const g = nuevoGuild();
        const { c } = prepararCarrera(g);
        const uGana = usuario(1000);
        carreras.apostar(c.id, uGana, 0, 100, c.empieza - 60000);
        const { canal } = canalFalso();
        canal.messages.edit.mockRejectedValue(new Error("Discord caído"));
        const client = clienteFalso(canal, g);
        await enviosCarreras.revisar(client, c.empieza, { azar: fijo(0), pausaMs: 0 });
        const final = carreras.obtener(c.id);
        expect(final.estado).toBe("resuelta");
        expect(final.ganador).toBe(0);
        const premio = Math.floor(100 * final.corredores[0].cuota);
        expect(efectivo(uGana)).toBe(900 + premio - impuestoDe(g, premio));
    });

    test("un mensaje antiguo en embed de carrera pasa a V2 al editarlo el cron", async () => {
        const g = nuevoGuild();
        const { c } = prepararCarrera(g);
        const { canal, edits } = canalFalso();
        const client = clienteFalso(canal, g);
        await enviosCarreras.revisar(client, c.empieza, { azar: fijo(0), pausaMs: 0 });
        expect(edits.length).toBe(6);
        for (const { payload } of edits) {
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.content).toBeNull();
            expect(payload.embeds).toEqual([]);
            expect(payload.attachments).toEqual([]);
            expect(tienePng(payload)).toBe(true);
        }
        expect(carreras.obtener(c.id).estado).toBe("resuelta");
    });

    test("pulsar dos veces el formulario de apuesta no cobra dos veces y una carrera cerrada no abre el modal", async () => {
        const g = nuevoGuild();
        const { c } = prepararCarrera(g);
        const u = usuario(1000);
        const enviar = () => {
            const i = interaccion(u, {
                customId: `carrera_modal_${c.id}_0`,
                fields: { getTextInputValue: () => "100" },
            });
            return i;
        };
        const primero = enviar();
        await carrerasCmd.handleModal({}, primero);
        expect(primero.reply.mock.calls[0][0].content).toMatch(/Apuesta hecha: \*\*100\*\*/);
        const segundo = enviar();
        await carrerasCmd.handleModal({}, segundo);
        expect(segundo.reply.mock.calls[0][0].content).toMatch(/una apuesta por persona/);
        expect(efectivo(u)).toBe(900);
        db.prepare("UPDATE carreras SET empieza = ? WHERE id = ?").run(Date.now() - 1000, c.id);
        const cerrada = interaccion(u, { customId: `carrera_apostar_${c.id}_1` });
        await carrerasCmd.handleButton({}, cerrada);
        expect(cerrada.showModal).not.toHaveBeenCalled();
        expect(cerrada.reply.mock.calls[0][0].content).toMatch(/cerradas/);
    });
});

describe("escenas y límites", () => {
    test("las escenas del bingo y las carreras se leen bien y muestran los datos del estado", () => {
        const carton = bingo.carton(fijo(0.37));
        const sala = bingoDibujo.dibujarSala({
            sala: 7,
            estado: "jugando",
            bote: 2000,
            bolas: [4, 18, 33, 22, 55, 38],
            cantadas: 6,
            total: 75,
        });
        expect(sala).toContain("BINGO #7");
        expect(sala).toContain("EN JUEGO · 6/75 bolas");
        expect(sala).toContain("N·38");
        expect(sala).toContain("2.000");
        expect(sala).not.toContain("★");
        expect((sala.match(/fill="#f2b51d"/g) || []).length).toBe(6);
        expect(sala).toContain(">75</text>");
        expectLegible(sala);
        for (const [estado, textoEsperado] of [
            ["esperando", "ESPERANDO JUGADORES"],
            ["terminada", "¡BINGO!"],
            ["cancelada", "CANCELADA"],
        ]) {
            const escena = bingoDibujo.dibujarSala({
                estado,
                bote: 200,
                bolas: estado === "terminada" ? [4, 18] : [],
                cantadas: 2,
                total: 75,
            });
            expect(escena).toContain(textoEsperado);
            expect(escena).toContain("B");
            expect(escena).toContain("O");
            expect(escena).toContain(">1</text>");
            expect(escena).toContain(">75</text>");
            expect(escena).not.toContain("★");
            expectLegible(escena);
        }
        const privado = bingoDibujo.dibujarCarton({ carton, marcadas: [carton[0][0], carton[1][0]], bolas: [38, 22], bote: 2000 });
        expect(privado).toContain("B");
        expect(privado).toContain("O");
        expect(privado).toContain(String(carton[0][0]));
        expect(privado).toContain("2.000");
        expectLegible(privado);

        const corredores = carreras.corredores(fijo(0.5));
        const pista = carreraDibujo.dibujarEscena(vistaEscena({ estado: "abierta", corredores, ganador: null }));
        for (const cab of corredores) expect(pista).toContain(cab.nombre);
        expect(pista).toContain("×");
        expect(pista).toContain('<rect x="24" y="34" width="652" height="52"');
        expect(pista).not.toContain('<rect x="0" y="34" width="652"');
        expectLegible(pista);
        const final = carreraDibujo.dibujarEscena(vistaEscena({ estado: "resuelta", corredores, ganador: 2 }));
        expect((final.match(/fill="#e3bd68"/g) || []).length).toBeGreaterThan((pista.match(/fill="#e3bd68"/g) || []).length);
        expectLegible(final);
    });

    test("los mensajes largos de salas caben en los límites de Components V2", () => {
        const g = nuevoGuild();
        guildSettings.setSetting(g, "bingo.entrada", 5000);
        const muchos = Array.from({ length: bingo.MAX_JUGADORES }, () => usuario(10000));
        const partida = bingo.abrir({ guildId: g, channelId: "c-bin", userId: muchos[0] }, { azar: fijo(0.37) }).partida;
        for (const u of muchos.slice(1)) bingo.entrar(partida.id, u, { azar: fijo(0.41) });
        const p = bingo.obtener(partida.id);
        const payload = mensajeSala(p);
        const limites = contarLimites(payload);
        expect(limites.componentes).toBeLessThanOrEqual(40);
        expect(limites.caracteres).toBeLessThanOrEqual(4000);
        expect(limites.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        expect(ids(payload).filter((id, i) => ids(payload).indexOf(id) !== i)).toEqual([]);

        const carton = mensajeCarton(p, bingo.jugadores(p.id)[0], []);
        const limitesCarton = contarLimites(carton);
        expect(limitesCarton.componentes).toBeLessThanOrEqual(40);
        expect(limitesCarton.caracteres).toBeLessThanOrEqual(4000);

        const corredores = carreras.corredores(fijo(0.5));
        const resuelta = {
            id: 99,
            guildId: g,
            corredores,
            estado: "resuelta",
            ganador: 0,
            empieza: SALIDA,
        };
        const ganadores = Array.from({ length: 10 }, (_, i) => ({ userId: `u-${i}`, premio: 1000 + i }));
        const carrera = mensajeCarrera(resuelta, null, ganadores);
        const limitesCarrera = contarLimites(carrera);
        expect(limitesCarrera.componentes).toBeLessThanOrEqual(40);
        expect(limitesCarrera.caracteres).toBeLessThanOrEqual(4000);
    });
});
