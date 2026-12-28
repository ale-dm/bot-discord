// ⚔️ Retos y 📋 Lo mío con el panel ordenado V2 (#1012): cada reto y cada jugada con su botón al lado, el mensaje
// público del reto en V2 con las menciones en el texto y el `allowedMentions`, los retos creados antes del cambio que se
// aceptan, resuelven y cancelan, los límites de Discord con listas largas y los vacíos. Sin Discord ni red real.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const retos = require("../src/systems/retos");
const bloqueosSistema = require("../src/systems/retos/bloqueos");
const { FLAG_V2 } = require("../src/paneles/v2");
const paneles = require("../src/paneles/retos");
const botones = require("../src/juegos/retos/retos");
const misJugadas = require("../src/paneles/misJugadas");
const { contarLimites } = require("./helpers/limitesV2");
const { json, texto, children, filas, selects, ids } = require("./helpers/v2");

const G = "g-1012";
const HORA = 3600 * 1000;
const DIA = 24 * HORA;
let n = 0;

afterEach(() => retos.__test.setRng(null));

const nuevo = (efectivo = 5000) => {
    const id = `u1012-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const enDias = (dias = 2) => new Date(Date.now() + dias * DIA).toISOString();

function partido(home = "Betis", away = "Sevilla", { matchId = `m1012-${++n}`, inicio = enDias() } = {}) {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'laliga', 2, 3, 4)",
    ).run(matchId, home, away, inicio);
    return matchId;
}

function comprobarV2(payload, nombre, { edicion = false, efimero = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (efimero) {
        expect({ nombre, efimero: payload.flags & MessageFlags.Ephemeral }).toEqual({
            nombre,
            efimero: MessageFlags.Ephemeral,
        });
    }
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    } else {
        expect(payload.content ?? null).toBeNull();
        expect(payload.embeds ?? []).toEqual([]);
    }
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const datos = json(payload);
    expect({ nombre, contenedor: datos.components[0]?.type }).toEqual({ nombre, contenedor: 17 });
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return false;
        if (c.type === 12) return true;
        return (c.components || []).some(recorrer) || recorrer(c.accessory);
    };
    expect({ nombre, sinImagen: !recorrer(datos.components[0]) }).toEqual({ nombre, sinImagen: true });
}

const interaccion = (userId, customId, extra = {}) => ({
    customId,
    guildId: G,
    guild: { id: G },
    channelId: "c-1012",
    user: { id: userId, username: userId, tag: userId },
    memberPermissions: { has: () => false },
    message: { id: "msg-1012", interaction: { user: { id: userId } } },
    options: { getString: () => null, getInteger: () => null },
    isButton: () => true,
    values: [],
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
    followUp: jest.fn(async () => ({ id: "msg-nuevo", channelId: "c-1012" })),
    ...extra,
});

describe("⚔️ pestaña de Retos en V2", () => {
    test("cada reto va en su bloque con el botón Ver al lado, y las acciones y pestañas salen ordenadas", () => {
        const a = nuevo();
        const b = nuevo();
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100, guildId: G, channelId: "c-retos" }).reto;
        retos.guardarMensaje(reto.id, "c-retos", "m-reto-1");
        const payload = paneles.buildRetos(b);
        comprobarV2(payload, "retos con uno");
        expect(texto(payload)).toMatch(/## ⚔️ Retos/);
        expect(texto(payload)).toContain("TE TOCA A TI");
        expect(texto(payload)).toContain("Piedra, papel o tijera");
        const secciones = children(payload).filter((c) => c.type === 9);
        expect(secciones).toHaveLength(1);
        expect(secciones[0].accessory).toMatchObject({ label: "Ver", style: 5 });
        expect(secciones[0].accessory.url).toContain(`/${G}/c-retos/m-reto-1`);
        expect(ids(payload)).toEqual(
            expect.arrayContaining(["retos_nuevo_partido", "retos_nuevo_duelo", "retos_nuevo_porra", "retos_caraacara", "retos_bloqueos"]),
        );
        expect(ids(payload).slice(-5)).toEqual([
            "juegos_casino",
            "juegos_salas",
            "juegos_apuestas_laliga",
            "juegos_retos",
            "juegos_jugadas",
        ]);
        expect(new Set(ids(payload)).size).toBe(ids(payload).length);
    });

    test("vacía explica qué es cada tipo, que no hay retos en ningún grupo y que se pulse Ver", () => {
        const payload = paneles.buildRetos(nuevo());
        comprobarV2(payload, "retos vacío");
        expect(texto(payload)).toContain("Nadie, de momento.");
        expect(texto(payload)).toContain("Ningún reto sin contestar.");
        expect(texto(payload)).toContain("Nada en juego.");
        expect(texto(payload)).toContain("Ninguno todavía.");
        expect(texto(payload)).toContain("Pulsa **Ver**");
        expect(children(payload).filter((c) => c.type === 9)).toEqual([]);
    });

    test("con muchos retos largos no pasa de 40 componentes ni de 4.000 caracteres y avisa de los que no caben", () => {
        const destinatario = nuevo(5000);
        const largo = "Equipo con un nombre larguísimo para la prueba ".repeat(4);
        for (let i = 0; i < 6; i++) {
            const c = nuevo();
            const matchId = partido(`${largo} local ${i}`, `${largo} visita ${i}`);
            const r = retos.crearPartido({ creador: c, rival: destinatario, matchId, eleccion: "home", cantidad: 10, guildId: G }).reto;
            retos.guardarMensaje(r.id, "c-retos", `m-largo-${i}`);
        }
        for (let i = 0; i < 2; i++) {
            const rival = nuevo();
            retos.crearDuelo({ creador: destinatario, rival, juego: "ppt", cantidad: 10, guildId: G }).reto;
        }
        const rival = nuevo();
        const duelo = retos.crearDuelo({ creador: destinatario, rival, juego: "ppt", cantidad: 10, guildId: G }).reto;
        retos.guardarMensaje(duelo.id, "c-retos", "m-duelo");
        retos.aceptar(duelo.id, rival);
        const payload = paneles.buildRetos(destinatario);
        comprobarV2(payload, "retos llenos");
        expect(texto(payload).match(/• \[#\d+\]/g) || []).toHaveLength(4);
        expect(new Set(ids(payload)).size).toBe(ids(payload).length);
    });

    test("con los cuatro grupos llenos cada grupo lleva sus líneas compactas dentro y el hueco se reparte", () => {
        const destinatario = nuevo(50000);
        const creadores = Array.from({ length: 5 }, () => nuevo(5000));
        let hechos = 0;
        for (const c of creadores) {
            for (let k = 0; k < 5; k++) {
                const matchId = partido(`Equipo largo del grupo ${hechos}`, `Visita larga ${hechos}`);
                const r = retos.crearPartido({
                    creador: c,
                    rival: destinatario,
                    matchId,
                    eleccion: "home",
                    cantidad: 10,
                    guildId: G,
                }).reto;
                retos.guardarMensaje(r.id, "c-retos", `m-grupos-${hechos}`);
                hechos += 1;
            }
        }
        for (let i = 0; i < 3; i++) {
            const rival = nuevo(5000);
            const enviado = retos.crearDuelo({ creador: destinatario, rival, juego: "dados", cantidad: 10, guildId: G }).reto;
            retos.guardarMensaje(enviado.id, "c-retos", `m-env-${i}`);
            const enJuego = retos.crearDuelo({ creador: rival, rival: destinatario, juego: "ppt", cantidad: 10, guildId: G }).reto;
            retos.aceptar(enJuego.id, destinatario);
            retos.guardarMensaje(enJuego.id, "c-retos", `m-juego-${i}`);
            const cerrado = retos.crearDuelo({ creador: destinatario, rival, juego: "ppt", cantidad: 10, guildId: G }).reto;
            retos.aceptar(cerrado.id, rival);
            retos.jugarPpt(cerrado.id, destinatario, "piedra");
            retos.jugarPpt(cerrado.id, rival, "tijera");
            retos.guardarMensaje(cerrado.id, "c-retos", `m-fin-${i}`);
        }
        const payload = paneles.buildRetos(destinatario);
        comprobarV2(payload, "retos cuatro grupos llenos");
        const cuerpo = texto(payload);
        const marcas = ["TE TOCA A TI (25)", "ESPERANDO RESPUESTA (3)", "EN JUEGO (3)", "ÚLTIMOS (3)"];
        const posiciones = marcas.map((m) => cuerpo.indexOf(`-# ${m}`));
        for (const p of posiciones) expect(p).toBeGreaterThan(-1);
        for (let i = 0; i < posiciones.length; i++) {
            const fin = i + 1 < posiciones.length ? posiciones[i + 1] : cuerpo.length;
            const trozo = cuerpo.slice(posiciones[i], fin);
            expect(trozo).toMatch(/• \[#\d+\]/);
        }
        expect(cuerpo).toMatch(/…y \d+ más/);
        expect(new Set(ids(payload)).size).toBe(ids(payload).length);
    });

    test("los retos que no caben con botón salen en líneas compactas con su enlace #id al mensaje", () => {
        const destinatario = nuevo(5000);
        const idsRetos = [];
        for (let i = 0; i < 4; i++) {
            const c = nuevo();
            const matchId = partido(`Equipo largo del partido ${i}`, `Visita larga ${i}`);
            const r = retos.crearPartido({ creador: c, rival: destinatario, matchId, eleccion: "home", cantidad: 10, guildId: G }).reto;
            retos.guardarMensaje(r.id, "c-retos", `m-compacto-${i}`);
            idsRetos.push(r.id);
        }
        const payload = paneles.buildRetos(destinatario);
        comprobarV2(payload, "retos con compactos");
        const cuerpo = texto(payload);
        const compactas = cuerpo.split("\n").filter((linea) => linea.startsWith("• [#"));
        expect(compactas).toHaveLength(2);
        for (const linea of compactas) {
            const m = /^• \[#(\d+)\]\(https:\/\/discord\.com\/channels\/g-1012\/c-retos\/(m-compacto-\d+)\)/.exec(linea);
            expect(m).not.toBeNull();
            expect(Number(m[1])).toBe(idsRetos[Number(m[2].split("-").at(-1))]);
        }
        const posicionGrupo = cuerpo.indexOf("-# TE TOCA A TI (4)");
        const posicionSiguiente = cuerpo.indexOf("-# ESPERANDO RESPUESTA");
        expect(posicionGrupo).toBeGreaterThan(-1);
        expect(posicionSiguiente).toBeGreaterThan(posicionGrupo);
        for (const linea of compactas) expect(cuerpo.indexOf(linea)).toBeLessThan(posicionSiguiente);
        for (const linea of cuerpo.split("\n")) {
            expect((linea.match(/\*\*/g) || []).length % 2).toBe(0);
        }
    });

    test("bloqueos y pasos para lanzar un reto salen en V2 y sin repetir ids", () => {
        const a = nuevo();
        const b = nuevo();
        retos.__test.setRng(() => 0.5);
        bloqueosSistema.bloquear(a, b);
        const vista = paneles.buildBloqueos(a);
        comprobarV2(vista, "bloqueos");
        expect(texto(vista)).toContain(`1. <@${b}>`);
        expect(ids(vista)).toEqual([`retos_desbloquear_${b}`, "juegos_retos"]);
        const p = retos.partidoDe(partido("Real Madrid", "Barcelona"));
        for (const [nombre, payload] of [
            ["elegir partido", paneles.buildElegirPartido(retos.partidosParaRetar())],
            ["elegir lado", paneles.buildElegirLado(p)],
            ["elegir juego", paneles.buildElegirJuego()],
            ["elegir rival", paneles.buildElegirRival("d_ppt", "x")],
        ]) {
            comprobarV2(payload, nombre);
            const lista = ids(payload);
            expect(lista.filter((id, i) => lista.indexOf(id) !== i)).toEqual([]);
        }
    });
});

describe("📋 Lo mío en V2", () => {
    test("cada jugada en juego lleva su botón al lado (Cancelar, Ver, Retirar) y la cabecera lleva el resumen", () => {
        const u = nuevo(5000);
        const futuro = enDias();
        const m1 = partido("Betis", "Sevilla");
        const m2 = partido("Celta", "Alavés");
        const apuesta = Number(
            db
                .prepare(
                    "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 100, 2, 0)",
                )
                .run(u, m1).lastInsertRowid,
        );
        const q = db
            .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', 'Jornada 18', 'abierta', ?)")
            .run(futuro).lastInsertRowid;
        db.prepare(
            "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time) VALUES (?, ?, 1, 'Betis', 'Sevilla', ?)",
        ).run(q, m1, futuro);
        db.prepare(
            "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, creada_en) VALUES (?, ?, '1', 100, ?)",
        ).run(q, u, futuro);
        // Una apuesta ya empezada pero con cuota reciente: se puede retirar (cash-out) pero no cancelar.
        db.prepare("UPDATE apuestas_partidos SET start_time = ?, cuotas_ts = ?, cuota_home = 1.5 WHERE match_id = ?").run(
            new Date(Date.now() - HORA).toISOString(),
            Date.now(),
            m2,
        );
        const retirable = Number(
            db
                .prepare(
                    "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 100, 2, 0)",
                )
                .run(u, m2).lastInsertRowid,
        );
        const panel = misJugadas.buildMisJugadas(u, "activas");
        comprobarV2(panel, "lo mío lleno");
        expect(texto(panel)).toMatch(/## 📋 Lo mío/);
        expect(texto(panel)).toContain("**🎰 Casino**");
        expect(texto(panel)).toContain("**⚽ Apuestas**");
        expect(texto(panel)).toContain("**⚔️ Retos**");
        const accesorios = children(panel)
            .filter((c) => c.type === 9)
            .map((c) => c.accessory);
        expect(accesorios).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ label: "Cancelar", custom_id: `misapuestas_cancelar_a${apuesta}_${u}` }),
                expect.objectContaining({ label: "Ver", custom_id: "quiniela_refrescar_laliga" }),
                expect.objectContaining({ label: "💸 Retirar 122", custom_id: `misapuestas_retirar_a${retirable}_${u}` }),
            ]),
        );
        expect(filas(panel).length).toBeLessThanOrEqual(5);
        expect(selects(panel).some((s) => s.custom_id === `misapuestas_cashsel_${u}`)).toBe(true);
        expect(ids(panel).slice(-5)).toEqual(["juegos_casino", "juegos_salas", "juegos_apuestas_laliga", "juegos_retos", "juegos_jugadas"]);
        expect(new Set(ids(panel)).size).toBe(ids(panel).length);
    });

    test("vacía y sin nada en resueltas sale en V2 y dentro de los límites", () => {
        const u = nuevo(0);
        for (const vista of ["activas", "historial"]) {
            const panel = misJugadas.buildMisJugadas(u, vista);
            comprobarV2(panel, `lo mío ${vista} vacío`);
            expect(texto(panel)).toMatch(/## 📋 Lo mío/);
        }
        expect(texto(misJugadas.buildMisJugadas(u, "activas"))).toContain("No tienes jugadas en juego ahora mismo.");
    });

    test("el botón Cancelar de una jugada abre la confirmación; otra persona no puede y el doble clic no devuelve dos veces", async () => {
        const u = nuevo(1000);
        const m = partido("Betis", "Sevilla");
        const id = Number(
            db
                .prepare(
                    "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 100, 2, 0)",
                )
                .run(u, m).lastInsertRowid,
        );
        const otro = nuevo();
        const intruso = interaccion(otro, `misapuestas_cancelar_a${id}_${u}`);
        await misJugadas.handleButton(null, intruso);
        expect(intruso.update).not.toHaveBeenCalled();
        expect(intruso.reply.mock.calls[0][0].content).toMatch(/Solo puedes ver tus propias apuestas/);
        expect(db.prepare("SELECT COUNT(*) AS n FROM apuestas_usuario WHERE id = ?").get(id).n).toBe(1);

        const abre = interaccion(u, `misapuestas_cancelar_a${id}_${u}`);
        await misJugadas.handleButton(null, abre);
        const confirmar = abre.update.mock.calls[0][0];
        comprobarV2(confirmar, "confirmar cancelar", { edicion: true });
        expect(ids(confirmar)).toEqual([`misapuestas_cancelarok_${id}_${u}`, `misapuestas_activas_${u}`]);
        expect(texto(confirmar)).toContain("Te devuelvo **90** 🪙");

        const ok = interaccion(u, `misapuestas_cancelarok_${id}_${u}`);
        await misJugadas.handleButton(null, ok);
        comprobarV2(ok.update.mock.calls[0][0], "apuesta cancelada", { edicion: true });
        expect(dinero.efectivo(u)).toBe(1090);
        const repetido = interaccion(u, `misapuestas_cancelarok_${id}_${u}`);
        await misJugadas.handleButton(null, repetido);
        expect(texto(repetido.update.mock.calls[0][0])).toContain("ya no se puede cancelar");
        expect(dinero.efectivo(u)).toBe(1090);
    });

    test("un botón o un select de un mensaje antiguo en embed pasa a V2 vaciando content y embeds", async () => {
        const u = nuevo(1000);
        const viejo = { id: "viejo", embeds: [{ data: { title: "Mis jugadas (antiguo)" } }], interaction: { user: { id: u } } };
        const i = interaccion(u, `misapuestas_activas_${u}`, { message: viejo });
        await misJugadas.handleButton(null, i);
        const payload = i.update.mock.calls[0][0];
        comprobarV2(payload, "lo mío desde mensaje antiguo", { edicion: true });
        expect(texto(payload)).toMatch(/## 📋 Lo mío/);

        // El select antiguo de cancelar sigue funcionando.
        const m = partido("Betis", "Sevilla");
        const id = Number(
            db
                .prepare(
                    "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 100, 2, 0)",
                )
                .run(u, m).lastInsertRowid,
        );
        const sel = interaccion(u, `misapuestas_cancelarsel_${u}`, { values: [String(id)], message: viejo });
        await misJugadas.handleSelect(null, sel);
        const confirmar = sel.update.mock.calls[0][0];
        comprobarV2(confirmar, "cancelar desde select antiguo", { edicion: true });
        expect(ids(confirmar)[0]).toBe(`misapuestas_cancelarok_${id}_${u}`);
    });

    test("las jugadas que no caben con botón salen en líneas compactas y con los nombres largos no se parte el markdown", () => {
        const u = nuevo(50000);
        for (let i = 0; i < 8; i++) {
            const m = partido(`Equipo ${i} con nombre larguísimo`, `Visitante ${i} también largo`);
            db.prepare(
                "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 10, 2, 0)",
            ).run(u, m);
        }
        const panel = misJugadas.buildMisJugadas(u, "activas");
        comprobarV2(panel, "lo mío con compactos");
        const cuerpo = texto(panel);
        expect(cuerpo).toContain("…y 3 más");
        expect(cuerpo).toContain("Equipo 7 con nombre larguí");
        for (const linea of cuerpo.split("\n")) {
            expect((linea.match(/\*\*/g) || []).length % 2).toBe(0);
        }
    });

    test("con 60 apuestas pendientes de nombres largos no pasa de 40 componentes ni de 4.000 caracteres", () => {
        const u = nuevo(100000);
        const largo = "Equipo con un nombre larguísimo para la prueba ".repeat(8);
        for (let i = 0; i < 60; i++) {
            const m = partido(`${largo}${i}`, `${largo} visita ${i}`);
            db.prepare(
                "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 10, 2, 0)",
            ).run(u, m);
        }
        const panel = misJugadas.buildMisJugadas(u, "activas");
        comprobarV2(panel, "lo mío 60 apuestas");
        expect(filas(panel).length).toBeLessThanOrEqual(5);
        expect(selects(panel).find((s) => s.custom_id === `misapuestas_cancelarsel_${u}`).options).toHaveLength(25);
        expect(texto(panel)).toMatch(/…y \d+ más/);
        expect(new Set(ids(panel)).size).toBe(ids(panel).length);
    });
});

describe("mensaje público del reto y menciones", () => {
    const modal = (userId, rival, fields = {}) =>
        interaccion(userId, `retos_modal_d_ppt_${rival}`, {
            fields: { getStringSelectValues: () => ["100"], getTextInputValue: (k) => fields[k] ?? "" },
        });

    test("al publicar un reto con rival, la mención va en el texto y solo suena el rival", async () => {
        const a = nuevo();
        const b = nuevo();
        const i = modal(a, b);
        await botones.handleModal(null, i);
        const publico = i.followUp.mock.calls[0][0];
        comprobarV2(publico, "reto público con rival");
        expect(texto(publico)).toContain(`<@${b}>, <@${a}> te ha retado.`);
        expect(publico.allowedMentions).toEqual({ parse: [], users: [b] });
        const retoId = db.prepare("SELECT MAX(id) AS id FROM retos").get().id;
        expect(ids(publico)).toEqual([
            `retos_aceptar_${retoId}`,
            `retos_contra_${retoId}`,
            `retos_rechazar_${retoId}`,
            `retos_cancelar_${retoId}`,
            `retos_bloquear_${retoId}`,
        ]);
    });

    test("un reto abierto no menciona a nadie en allowedMentions y la mención del creador no suena", async () => {
        const a = nuevo();
        const i = interaccion(a, "retos_abierto_d_ppt");
        await botones.handleButton(null, i);
        const idModal = i.showModal.mock.calls[0][0].data.custom_id;
        expect(idModal).toBe("retos_modal_d_ppt_abierto");
        const envia = interaccion(a, idModal, {
            fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
        });
        await botones.handleModal(null, envia);
        const publico = envia.followUp.mock.calls[0][0];
        comprobarV2(publico, "reto público abierto");
        expect(publico.allowedMentions).toEqual({ parse: [], users: [] });
        expect(texto(publico)).toContain("cualquiera");
        expect(texto(publico)).toContain(`<@${a}>`);
    });

    test("una porra abierta lleva cada opción en su bloque con su botón, y cerrada ya no ofrece los botones de las opciones", () => {
        const a = nuevo();
        const b = nuevo();
        const porra = retos.crearPorra({ creador: a, pregunta: "¿Lloverá?", opciones: ["Sí", "No", "Ni idea"], cantidad: 100 }).reto;
        retos.entrarPorra(porra.id, b, 0);
        const abierta = paneles.mensajeReto(retos.obtener(porra.id));
        comprobarV2(abierta, "porra abierta");
        const secciones = children(abierta).filter((c) => c.type === 9);
        expect(secciones).toHaveLength(3);
        expect(secciones[0].accessory.custom_id).toBe(`retos_porra_op_0_${porra.id}`);
        expect(ids(abierta)).toEqual([
            `retos_porra_op_0_${porra.id}`,
            `retos_porra_op_1_${porra.id}`,
            `retos_porra_op_2_${porra.id}`,
            `retos_porra_cerrar_${porra.id}`,
            `retos_porra_resolver_${porra.id}`,
            `retos_porra_anular_${porra.id}`,
        ]);
        retos.cerrarPorra(porra.id, a, true);
        const cerrada = paneles.mensajeReto(retos.obtener(porra.id));
        comprobarV2(cerrada, "porra cerrada");
        expect(ids(cerrada)).toEqual([`retos_porra_resolver_${porra.id}`, `retos_porra_anular_${porra.id}`]);
        expect(texto(cerrada)).toContain("Apuestas cerradas");
        expect(texto(cerrada)).toContain("1. Sí");
    });
});

describe("retos creados antes del cambio", () => {
    const viejo = (userId, extra = {}) =>
        interaccion(userId, "", {
            message: {
                id: "m-viejo",
                embeds: [{ data: { title: "Reto antiguo", description: "en embed" } }],
                content: "texto viejo",
                interaction: { user: { id: userId } },
            },
            ...extra,
        });

    test("se aceptan desde un mensaje con embed y el mensaje pasa a V2 vaciando content y embeds", async () => {
        const a = nuevo();
        const b = nuevo();
        const r = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100, channelId: "c-viejo" });
        retos.guardarMensaje(r.reto.id, "c-viejo", "m-viejo");
        const i = viejo(b, { customId: `retos_aceptar_${r.reto.id}` });
        await botones.handleButton(null, i);
        const editado = i.update.mock.calls[0][0];
        comprobarV2(editado, "aceptar reto antiguo", { edicion: true });
        expect(texto(editado)).toMatch(/Ronda 1/);
        expect(retos.obtener(r.reto.id).estado).toBe("en_juego");

        // Pulsar otra vez no cobra ni cambia nada más.
        const otra = viejo(b, { customId: `retos_aceptar_${r.reto.id}` });
        await botones.handleButton(null, otra);
        expect(otra.update).not.toHaveBeenCalled();
        expect(otra.reply.mock.calls[0][0].content).toMatch(/ya no está pendiente|ya está/);
    });

    test("se resuelven y el cron edita el mensaje viejo por channelId/messageId a V2 con content null y embeds vacíos", async () => {
        const a = nuevo();
        const b = nuevo();
        const r = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100, channelId: "c-viejo" });
        retos.guardarMensaje(r.reto.id, "c-viejo", "m-viejo");
        retos.aceptar(r.reto.id, b);
        for (const [userId, jugada] of [
            [a, "piedra"],
            [b, "tijera"],
        ]) {
            const i = viejo(userId, { customId: `retos_ppt_${jugada}_${r.reto.id}` });
            await botones.handleButton(null, i);
            comprobarV2(i.update.mock.calls[0][0], `jugada PPT de reto antiguo (${jugada})`, { edicion: true });
        }
        expect(retos.obtener(r.reto.id).estado).toBe("resuelto");

        const editados = [];
        const client = {
            channels: { fetch: jest.fn(async () => ({ messages: { edit: async (id, payload) => editados.push({ id, payload }) } })) },
            users: { fetch: async () => ({ send: async () => {} }) },
        };
        await botones.actualizarMensajes(client, [r.reto.id]);
        expect(client.channels.fetch).toHaveBeenCalledWith("c-viejo");
        expect(editados).toHaveLength(1);
        expect(editados[0].id).toBe("m-viejo");
        comprobarV2(editados[0].payload, "edición del reto viejo", { edicion: true });
        expect(texto(editados[0].payload)).toContain("Gana");
        expect(dinero.efectivo(a)).toBe(5100);
        expect(dinero.efectivo(b)).toBe(4900);
    });

    test("se cancelan desde el mensaje viejo y se devuelve el dinero", async () => {
        const a = nuevo();
        const b = nuevo();
        const matchId = partido("Betis", "Sevilla");
        const r = retos.crearPartido({
            creador: a,
            rival: b,
            matchId,
            eleccion: "home",
            cantidad: 200,
            channelId: "c-viejo",
        });
        retos.guardarMensaje(r.reto.id, "c-viejo", "m-viejo");
        expect(dinero.efectivo(a)).toBe(4800);
        const i = viejo(a, { customId: `retos_cancelar_${r.reto.id}` });
        await botones.handleButton(null, i);
        const editado = i.update.mock.calls[0][0];
        comprobarV2(editado, "cancelar reto antiguo", { edicion: true });
        expect(texto(editado)).toContain("Devuelto");
        expect(retos.obtener(r.reto.id).estado).toBe("devuelto");
        expect(dinero.efectivo(a)).toBe(5000);
    });

    test("las vistas privadas de retos salen en V2 privado", () => {
        retos.__test.setRng(() => 0);
        const a = nuevo();
        const b = nuevo();
        const duelo = retos.crearDuelo({ creador: a, rival: b, juego: "blackjack", cantidad: 100 }).reto;
        retos.aceptar(duelo.id, b);
        const mano = paneles.vistaManoBlackjack(retos.obtener(duelo.id), a);
        comprobarV2(mano, "mano de blackjack", { efimero: true });
        expect(ids(mano)).toEqual([`retos_bj_pedir_${duelo.id}`, `retos_bj_plantar_${duelo.id}`, `retos_bj_doblar_${duelo.id}`]);
        const porra = retos.crearPorra({ creador: a, pregunta: "¿Sí?", opciones: ["Sí", "No"], cantidad: 10 }).reto;
        comprobarV2(paneles.elegirGanadoraPorra(porra), "elegir ganadora", { efimero: true });
        comprobarV2(paneles.elegirRivalCaraACara(), "elegir rival cara a cara", { efimero: true });
        comprobarV2(paneles.vistaCaraACara(a, b, retos.caraACara(a, b)), "cara a cara vacío", { efimero: true });
    });
});
