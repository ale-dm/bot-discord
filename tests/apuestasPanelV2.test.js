// ⚽ Apuestas y 🧾 Quiniela con el panel ordenado V2 (#1011): las cinco pantallas (lista, partido, combinada,
// exchange y quiniela) con sus estados vacíos, cerrados y largos; límites de Discord, doble pulsación, paneles ajenos,
// botones y menús de mensajes antiguos y la API de cuotas caída. Sin Discord ni red real.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const apuestas = require("../src/juegos/apuestas/apuestas");
const quiniela = require("../src/juegos/apuestas/quiniela");
const editor = require("../src/juegos/apuestas/quiniela/editor");
const combinada = require("../src/juegos/apuestas/combinada");
const combinadas = require("../src/systems/apuestas/combinadas");
const exchange = require("../src/systems/apuestas/exchange");
const exchangeUi = require("../src/juegos/apuestas/exchange");
const { pantallaCombinada } = require("../src/paneles/combinada");
const { vistaLibro, vistaMias, idConfirmar } = require("../src/paneles/exchange");
const { pantallaPartido } = require("../src/juegos/apuestas/partido");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto: textoV2, titulo: tituloV2, ids: idsV2, filas: filasV2 } = require("./helpers/v2");

jest.mock("../src/services/oddsApi", () => ({
    ...jest.requireActual("../src/services/oddsApi"),
    sincronizarPartidos: jest.fn(async () => [{ id: "ok" }]),
}));
const oddsApi = require("../src/services/oddsApi");

const G = "g-apuestas-1011";
const HORA = 60 * 60 * 1000;
let n = 0;

const futuro = (horas = 24) => new Date(Date.now() + horas * HORA).toISOString();
const pasado = (horas = 1) => new Date(Date.now() - horas * HORA).toISOString();

guildSettings.setSetting(G, "casino.global_cooldown_sec", 0);
guildSettings.setSetting(G, "casino.daily_limit", 0);
guildSettings.setSetting(G, "apuestas.tope_diario", 0);
guildSettings.setSetting(G, "apuestas.max_partido", 0);

function jugador(efectivo = 5000) {
    const id = `u1011-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}

function partido({
    id = `m1011-${++n}`,
    home = "Betis",
    away = "Sevilla",
    deporte = "laliga",
    start = futuro(),
    estado = "abierto",
    cuotas = [2.1, 3.3, 3.4],
    extra = {},
} = {}) {
    db.prepare(
        `INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte,
            cuota_home, cuota_draw, cuota_away, cuota_mas, cuota_menos, total_linea, cuota_casa, cuota_fuera, hcap_linea,
            cuota_ambos_si, cuota_ambos_no, cuota_dc_1x, cuota_dc_12, cuota_dc_x2)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, @mas, @menos, @linea, @casa, @fuera, @hcap, @ambossi, @ambosno, @dc1x, @dc12, @dcx2)`,
    ).run(id, home, away, start, estado, deporte, ...cuotas, {
        mas: extra.mas ?? null,
        menos: extra.menos ?? null,
        linea: extra.linea ?? null,
        casa: extra.casa ?? null,
        fuera: extra.fuera ?? null,
        hcap: extra.hcap ?? null,
        ambossi: extra.ambossi ?? null,
        ambosno: extra.ambosno ?? null,
        dc1x: extra.dc1x ?? null,
        dc12: extra.dc12 ?? null,
        dcx2: extra.dcx2 ?? null,
    });
    return db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = ?").get(id);
}

function quinielaAbierta({ partidos = 10, nombres = null, inicio = futuro(48), jornada = "Jornada 1011" } = {}) {
    const id = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', ?, 'abierta', ?)")
        .run(jornada, new Date().toISOString()).lastInsertRowid;
    for (let i = 0; i < partidos; i++) {
        const home = nombres ? `${nombres} local ${i}` : `Local ${i}`;
        const away = nombres ? `${nombres} visitante ${i}` : `Visitante ${i}`;
        db.prepare(
            "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(id, `qm-${id}-${i}`, i + 1, home, away, new Date(Date.parse(inicio) + i * HORA).toISOString());
    }
    return Number(id);
}

function interaccion(userId, extra = {}) {
    return {
        customId: "",
        guildId: G,
        guild: { id: G },
        user: { id: userId, username: userId, tag: userId },
        memberPermissions: { has: () => false },
        message: { id: `msg-${userId}`, interaction: { user: { id: userId } } },
        options: { getString: () => null, getInteger: () => null },
        isButton: () => Boolean(extra.customId),
        values: [],
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        ...extra,
    };
}
const ultimo = (mock) => mock.mock.calls.at(-1)?.[0];

function comprobarV2(payload, nombre, { efimero = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (efimero) expect({ nombre, efimero: payload.flags & MessageFlags.Ephemeral }).toEqual({ nombre, efimero: MessageFlags.Ephemeral });
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    expect(payload.files ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const json = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
    expect({ nombre, contenedor: json.components[0]?.type }).toEqual({ nombre, contenedor: 17 });
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return false;
        if (c.type === 12) return true;
        return (c.components || []).some(recorrer) || recorrer(c.accessory);
    };
    expect({ nombre, sinImagen: !recorrer(json.components[0]) }).toEqual({ nombre, sinImagen: true });
}

beforeEach(() => {
    for (const tabla of [
        "exchange_cruces",
        "exchange_ordenes",
        "sistema_combinaciones",
        "sistema_patas",
        "sistemas",
        "combinada_patas",
        "combinadas",
        "quiniela_borrador",
        "quiniela_apuestas",
        "quiniela_partidos",
        "quinielas",
        "apuestas_usuario",
        "apuestas_partidos",
        "action_limits",
    ]) {
        db.prepare(`DELETE FROM ${tabla}`).run();
    }
    editor.sesionesQuiniela.clear();
    oddsApi.sincronizarPartidos.mockReset();
    oddsApi.sincronizarPartidos.mockResolvedValue([{ id: "ok" }]);
});

describe("lista de partidos", () => {
    test("sale en V2, una sección con su botón Apostar por partido y las cuotas y horas de siempre", async () => {
        const start = "2099-01-01T20:05:00.000Z";
        const m = partido({ id: "lista-1", home: "Betis", away: "Sevilla", start, cuotas: [2.1, 3.3, 3.4] });
        partido({ id: "lista-2", home: "Celta", away: "Alavés", start, cuotas: [2, 3.1, 4] });
        const i = interaccion(jugador());
        await apuestas.run(null, i, 1, "laliga");
        const payload = ultimo(i.reply);
        comprobarV2(payload, "lista");
        expect(tituloV2(payload)).toMatch(/⚽ Apuestas · LaLiga/);
        expect(textoV2(payload)).toContain("Betis – Sevilla");
        expect(textoV2(payload)).toContain("2.1 · 3.3 · 3.4");
        expect(textoV2(payload)).toContain(new Date(start).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
        const secciones = JSON.parse(JSON.stringify(payload)).components[0].components.filter((c) => c.type === 9);
        expect(secciones).toHaveLength(2);
        expect(secciones[0].accessory).toMatchObject({ label: "Apostar", custom_id: `apuestas_partido_${m.match_id}`, style: 3 });
        expect(idsV2(payload)).toEqual(
            expect.arrayContaining([`apuestas_partido_${m.match_id}`, "quiniela_refrescar_laliga", "liga_ver", "combinada_abrir"]),
        );
        expect(idsV2(payload).slice(-5)).toEqual([
            "juegos_casino",
            "juegos_salas",
            "juegos_apuestas_laliga",
            "juegos_retos",
            "juegos_jugadas",
        ]);
        expect(filasV2(payload).some((f) => f.components.some((c) => c.type === 3))).toBe(false);
    });

    test("con la jornada más larga (25 partidos y nombres largos) ninguna página pasa de 40 componentes ni de 4.000 caracteres", async () => {
        const largo = "Equipo ".repeat(25);
        for (let k = 0; k < 25; k++) partido({ id: `largo-${k}`, home: `${largo} ${k}`, away: `${largo} visita`, start: futuro(48 + k) });
        for (let page = 1; page <= 7; page++) {
            const i = interaccion(jugador());
            await apuestas.run(null, i, page, "laliga");
            const payload = ultimo(i.reply);
            comprobarV2(payload, `lista página ${page}`);
            const secciones = JSON.parse(JSON.stringify(payload)).components[0].components.filter((c) => c.type === 9);
            expect(secciones).toHaveLength(page === 7 ? 1 : 4);
            if (page === 1) expect(idsV2(payload)).toContain("apuestas_pagina_laliga_2");
            if (page === 7) expect(idsV2(payload)).toContain("apuestas_pagina_laliga_6");
        }
    });

    test("vacía o con la API caída enseña el aviso en V2 en privado y sin romper", async () => {
        const vacio = interaccion(jugador());
        oddsApi.sincronizarPartidos.mockResolvedValueOnce([]);
        await apuestas.run(null, vacio, 1, "laliga");
        const pVacio = ultimo(vacio.reply);
        comprobarV2(pVacio, "lista vacía", { efimero: true });
        expect(textoV2(pVacio)).toMatch(/No hay partidos disponibles/);

        const caido = interaccion(jugador());
        oddsApi.sincronizarPartidos.mockRejectedValueOnce(new Error("sin red"));
        await apuestas.run(null, caido, 1, "laliga");
        const pCaido = ultimo(caido.reply);
        comprobarV2(pCaido, "API caída", { efimero: true });
        expect(textoV2(pCaido)).toMatch(/No se pudo obtener la información de la API/);
        expect(caido.update).not.toHaveBeenCalled();
    });

    test("los botones y el menú de una lista antigua siguen funcionando y llevan a pantallas V2", async () => {
        const m = partido({ id: "viejo-1", home: "Betis", away: "Sevilla" });
        const viejo = interaccion(jugador(), { customId: "apuestas_select_partido", values: [m.match_id] });
        await apuestas.handleSelectMenu(null, viejo);
        const ficha = ultimo(viejo.reply);
        comprobarV2(ficha, "ficha desde select antiguo");
        expect(textoV2(ficha)).toContain("⚽ Betis vs Sevilla");

        const pagina = interaccion(jugador(), { customId: "apuestas_pagina_laliga_1" });
        await apuestas.handleButton(null, pagina);
        comprobarV2(ultimo(pagina.update), "lista desde botón antiguo");
    });
});

describe("ficha de partido", () => {
    test("enseña cuotas, probabilidades, marcador exacto y mercados, con los botones por grupos", () => {
        const m = partido({
            id: "ficha-1",
            start: "2099-01-01T20:05:00.000Z",
            extra: { mas: 1.8, menos: 2.1, linea: 2.5, ambossi: 1.7, ambosno: 2.1, dc1x: 1.2, dc12: 1.3, dcx2: 1.9 },
        });
        const payload = pantallaPartido(m);
        comprobarV2(payload, "ficha");
        expect(tituloV2(payload)).toBe("⚽ Betis vs Sevilla");
        expect(textoV2(payload)).toContain("**Resultado**");
        expect(textoV2(payload)).toMatch(/cuota `2\.1` · \d+,\d %/);
        expect(textoV2(payload)).toContain("Marcador exacto**: premio fijo de `×8`");
        expect(textoV2(payload)).toContain("**Ambos marcan**");
        expect(textoV2(payload)).toContain("⚽ Ambos marcan: Sí: cuota `1.7`");
        expect(textoV2(payload)).toContain("**Doble oportunidad**");
        const filas = filasV2(payload);
        expect(filas.map((f) => f.components.map((c) => c.custom_id || c.type))).toEqual([
            ["apuesta_home_ficha-1", "apuesta_draw_ficha-1", "apuesta_away_ficha-1"],
            ["apuesta_exacto_ficha-1", "exchange_ver_ficha-1"],
            ["apuesta_mercado_mas_ficha-1", "apuesta_mercado_menos_ficha-1"],
            ["apuesta_mercado_ambossi_ficha-1", "apuesta_mercado_ambosno_ficha-1"],
            ["apuesta_mercado_dc1x_ficha-1", "apuesta_mercado_dc12_ficha-1", "apuesta_mercado_dcx2_ficha-1"],
            ["apuesta_alerta_ficha-1"],
            ["combinada_sumar_ficha-1"],
        ]);
    });

    test("con todos los mercados y nombres largos la ficha cabe en 40 componentes y 4.000 caracteres", () => {
        const largo = "Equipo ".repeat(25);
        const m = partido({
            id: "ficha-todos",
            home: `${largo} A`,
            away: `${largo} B`,
            extra: {
                mas: 1.8,
                menos: 2.1,
                linea: 2.5,
                casa: 1.9,
                fuera: 1.95,
                hcap: -1.5,
                ambossi: 1.7,
                ambosno: 2.1,
                dc1x: 1.2,
                dc12: 1.3,
                dcx2: 1.9,
            },
        });
        const payload = pantallaPartido(m);
        comprobarV2(payload, "ficha con todos los mercados y nombres largos");
        const filas = filasV2(payload);
        expect(filas).toHaveLength(7);
        for (const fila of filas) expect(fila.components.length).toBeLessThanOrEqual(5);
        expect(textoV2(payload)).toContain("**Goles**");
    });

    test("un partido empezado sale cerrado y con todos los botones y el menú desactivados", () => {
        const m = partido({ id: "cerrado-1", start: pasado(1), estado: "abierto" });
        const payload = pantallaPartido(m);
        comprobarV2(payload, "partido cerrado");
        expect(textoV2(payload)).toMatch(/apuestas cerradas/);
        const botones = filasV2(payload)
            .flatMap((f) => f.components)
            .filter((c) => c.type === 2);
        expect(botones.length).toBeGreaterThan(0);
        expect(botones.every((b) => b.disabled)).toBe(true);
        expect(filasV2(payload).at(-1).components[0].disabled).toBe(true);
    });

    test("pulsar dos veces el formulario de apuesta no cobra dos veces", async () => {
        const m = partido({ id: "doble-1" });
        const u = jugador(1000);
        const campos = { getStringSelectValues: () => null, getTextInputValue: () => "100" };
        const modal = () => interaccion(u, { customId: `apuestas_modal_home_${m.match_id}`, fields: campos });
        const primero = modal();
        await apuestas.handleModal(null, primero);
        const registro = ultimo(primero.reply);
        comprobarV2(registro, "apuesta registrada");
        expect(tituloV2(registro)).toBe("✅ ¡Apuesta registrada!");
        expect(textoV2(registro)).toMatch(/Cantidad:\*\* `100` monedas/);
        expect(dinero.efectivo(u)).toBe(900);
        const segundo = modal();
        await apuestas.handleModal(null, segundo);
        comprobarV2(ultimo(segundo.reply), "apuesta repetida", { efimero: true });
        expect(textoV2(ultimo(segundo.reply))).toMatch(/Ya has apostado/);
        expect(dinero.efectivo(u)).toBe(900);
        expect(db.prepare("SELECT COUNT(*) AS n FROM apuestas_usuario WHERE user_id = ?").get(u).n).toBe(1);
    });

    test("con nombres largos la ficha no pasa los límites", () => {
        const largo = "Equipo ".repeat(25);
        comprobarV2(pantallaPartido(partido({ id: "largo-ficha", home: `${largo} A`, away: `${largo} B` })), "ficha larga");
    });
});

describe("combinada", () => {
    test("vacía y con patas sale en V2, con Quitar junto a cada pata", () => {
        const u = jugador();
        const vacia = pantallaCombinada(u);
        comprobarV2(vacia, "combinada vacía", { efimero: false });
        expect(textoV2(vacia)).toMatch(/Todavía no has sumado/);
        expect(idsV2(vacia)).toContain("combinada_apostar");
        expect(
            JSON.parse(JSON.stringify(vacia))
                .components[0].components.find((c) => c.type === 1)
                .components.find((b) => b.custom_id === "combinada_apostar").disabled,
        ).toBe(true);

        const a = partido({ id: "comb-a", home: "Betis", away: "Sevilla", cuotas: [2, 3, 4] });
        const b = partido({ id: "comb-b", home: "Celta", away: "Alavés", cuotas: [2, 3, 4] });
        combinadas.sumar(u, a.match_id, "home");
        combinadas.sumar(u, b.match_id, "draw");
        const p = pantallaCombinada(u);
        comprobarV2(p, "combinada con patas");
        expect(textoV2(p)).toMatch(/Cuota total:\*\* `6`/);
        expect(textoV2(p)).toMatch(/cobrarías \*\*600\*\*/);
        const secciones = JSON.parse(JSON.stringify(p)).components[0].components.filter((c) => c.type === 9);
        expect(secciones.map((s) => s.accessory.custom_id)).toEqual([`combinada_quitar_${a.match_id}`, `combinada_quitar_${b.match_id}`]);
    });

    test("pulsar dos veces el formulario no cobra dos veces y otra persona no toca el boleto ajeno", async () => {
        const u = jugador(1000);
        const a = partido({ id: "comb-d1" });
        const b = partido({ id: "comb-d2" });
        combinadas.sumar(u, a.match_id, "home");
        combinadas.sumar(u, b.match_id, "draw");
        const campos = { getStringSelectValues: () => null, getTextInputValue: () => "100" };
        const modal = () => interaccion(u, { customId: "combinada_modal_apostar", fields: campos });
        const uno = modal();
        await combinada.handleModal(null, uno);
        const confirmacion = ultimo(uno.reply);
        comprobarV2(confirmacion, "combinada registrada", { efimero: true });
        expect(JSON.parse(JSON.stringify(confirmacion)).components[0].components.some((c) => c.type === 14)).toBe(false);
        expect(dinero.efectivo(u)).toBe(900);
        await combinada.handleModal(null, modal());
        expect(dinero.efectivo(u)).toBe(900);

        combinadas.sumar(u, partido({ id: "comb-ajena" }).match_id, "home");
        const otro = jugador();
        const ajena = interaccion(otro, { customId: "combinada_quitar_comb-ajena" });
        await combinada.handleButton(null, ajena);
        expect(combinadas.borrador(u)).toHaveLength(1);
        expect(combinadas.borrador(otro)).toHaveLength(0);
    });

    test("con cinco patas y nombres largos no se pasa de los límites", () => {
        const u = jugador();
        const largo = "Equipo ".repeat(25);
        for (let k = 0; k < 5; k++)
            combinadas.sumar(u, partido({ id: `comb-l${k}`, home: `${largo} ${k}`, away: `${largo} v` }).match_id, "home");
        comprobarV2(pantallaCombinada(u, "✅ aviso largo ".repeat(20)), "combinada larga");
    });
});

describe("exchange", () => {
    test("el libro y «Mis órdenes» salen en V2, con el menú de cancelar junto a lo que afecta", async () => {
        const u = jugador(100000);
        const m = partido({ id: "ex-1", home: "Betis", away: "Sevilla" });
        const vacio = vistaLibro(m);
        comprobarV2(vacio, "libro vacío");
        expect(textoV2(vacio)).toContain("_sin órdenes_");
        exchange.publicar({ userId: u, matchId: m.match_id, eleccion: "home", cuota: 1.9, cantidad: 300 });
        const libro = vistaLibro(m);
        comprobarV2(libro, "libro con orden");
        expect(textoV2(libro)).toContain("`1.9` · 300 🪙");
        const mias = vistaMias(u);
        comprobarV2(mias, "mis órdenes");
        expect(textoV2(mias)).toMatch(/A favor/);
        expect(idsV2(mias)).toContain("exchange_cancelar");
        const ordenId = exchange.deUsuario(u).ordenes[0].id;
        const otro = jugador(100000);
        const ajeno = interaccion(otro, { customId: "exchange_cancelar", values: [String(ordenId)] });
        await exchangeUi.handleSelect(null, ajeno);
        expect(exchange.deUsuario(u).ordenes[0].estado).toBe("abierta");
        expect(dinero.efectivo(u)).toBe(99700);
    });

    test("publicar y cruzar piden confirmación en V2 y un doble clic no cobra dos veces", async () => {
        const u = jugador(100000);
        const m = partido({ id: "ex-doble" });
        const campos = (eleccion, cuota, cantidad) => ({
            getStringSelectValues: () => [eleccion],
            getTextInputValue: (k) => (k === "cuota" ? cuota : cantidad),
        });
        const modal = interaccion(u, { customId: `exchange_modal_publicar_${m.match_id}`, fields: campos("home", "2", "200") });
        await exchangeUi.handleModal(null, modal);
        const conf = ultimo(modal.reply);
        comprobarV2(conf, "confirmar publicar", { efimero: true });
        expect(textoV2(conf)).toContain("cobras **396** 🪙 (comisión de 4)");
        const ok = interaccion(u, { customId: idConfirmar("pub", m, "home", 2, 200) });
        await exchangeUi.handleButton(null, ok);
        comprobarV2(ultimo(ok.update), "publicada");
        expect(dinero.efectivo(u)).toBe(99800);
        const bis = interaccion(u, { customId: idConfirmar("pub", m, "home", 2, 200) });
        await exchangeUi.handleButton(null, bis);
        expect(dinero.efectivo(u)).toBe(99800);
        expect(exchange.deUsuario(u).ordenes).toHaveLength(1);
        expect(ultimo(bis.reply).content).toMatch(/ya se ha usado/);

        const lay = jugador(100000);
        const cruzar = interaccion(lay, { customId: `exchange_modal_casar_${m.match_id}`, fields: campos("home", "2", "200") });
        await exchangeUi.handleModal(null, cruzar);
        const confC = ultimo(cruzar.reply);
        comprobarV2(confC, "confirmar cruzar", { efimero: true });
        expect(textoV2(confC)).toContain("Arriesgas **200** 🪙");
        const okC = interaccion(lay, { customId: idsV2(confC)[0] });
        await exchangeUi.handleButton(null, okC);
        expect(dinero.efectivo(lay)).toBe(99800);
        const bisC = interaccion(lay, { customId: idsV2(confC)[0] });
        await exchangeUi.handleButton(null, bisC);
        expect(dinero.efectivo(lay)).toBe(99800);
    });

    test("con muchas órdenes y nombres largos «Mis órdenes» cabe en los límites", () => {
        const u = jugador(2_000_000);
        const largo = "Equipo ".repeat(25);
        for (let k = 0; k < 10; k++) {
            const m = partido({ id: `ex-l${k}`, home: `${largo} ${k}`, away: `${largo} v` });
            exchange.publicar({ userId: u, matchId: m.match_id, eleccion: "home", cuota: 2, cantidad: 5000 });
        }
        comprobarV2(vistaMias(u, "✅ aviso ".repeat(30)), "mis órdenes llenas");
    });
});

describe("quiniela", () => {
    test("sin quiniela sale el aviso vacío en V2 (con botón de crear solo para admin)", async () => {
        const u = jugador();
        const normal = interaccion(u);
        await quiniela.run(null, normal);
        const sin = ultimo(normal.reply);
        comprobarV2(sin, "sin quiniela");
        expect(textoV2(sin)).toMatch(/No hay quiniela activa/);
        expect(idsV2(sin)).not.toContain("quiniela_crear_laliga");

        const admin = interaccion(u, { memberPermissions: { has: (p) => p === "Administrator" } });
        await quiniela.run(null, admin);
        expect(idsV2(ultimo(admin.reply))).toContain("quiniela_crear_laliga");
    });

    test("la quiniela abierta, con y sin apuesta, sale en V2 y la jornada de 10 con nombres largos cabe en los límites", async () => {
        const u = jugador();
        const largo = "Equipo ".repeat(25);
        const id = quinielaAbierta({ partidos: 10, nombres: largo });
        const i = interaccion(u);
        await quiniela.run(null, i);
        const abierta = ultimo(i.reply);
        comprobarV2(abierta, "quiniela abierta");
        expect(textoV2(abierta)).toMatch(/💰 Bote actual: \*\*0\*\* monedas/);
        expect(textoV2(abierta)).toMatch(/1 = Local, X = Empate, 2 = Visitante/);
        expect(idsV2(abierta)[0]).toBe(`quiniela_apostar_${id}`);
        expect(idsV2(abierta).slice(-5)).toHaveLength(5);

        db.prepare(
            "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, creada_en) VALUES (?, ?, '1111111111', 100, ?)",
        ).run(id, u, new Date().toISOString());
        const conApuesta = interaccion(u);
        await quiniela.run(null, conApuesta);
        const p = ultimo(conApuesta.reply);
        comprobarV2(p, "quiniela con apuesta");
        expect(textoV2(p)).toMatch(/Tu quiniela \(100/);
        expect(textoV2(p)).toMatch(/1⏳ 1⏳ 1⏳/);

        const editorPayload = interaccion(jugador(), { customId: `quiniela_apostar_${id}` });
        await quiniela.handleButton(null, editorPayload);
        comprobarV2(ultimo(editorPayload.reply), "editor largo", { efimero: true });
    });

    test("la quiniela cerrada lo dice y desactiva Apostar; el editor bloqueado desactiva 1/X/2", async () => {
        const u = jugador();
        const id = quinielaAbierta({ partidos: 5, inicio: pasado(1) });
        const i = interaccion(u);
        await quiniela.run(null, i);
        const cerrada = ultimo(i.reply);
        comprobarV2(cerrada, "quiniela cerrada");
        expect(textoV2(cerrada)).toMatch(/La quiniela ya está cerrada/);
        const apostar = JSON.parse(JSON.stringify(cerrada))
            .components[0].components.flatMap((c) => c.components || [])
            .find((b) => b.custom_id === `quiniela_apostar_${id}`);
        expect(apostar.disabled).toBe(true);

        const ed = interaccion(u, { customId: `quiniela_apostar_${id}` });
        await quiniela.handleButton(null, ed);
        const editorPayload = ultimo(ed.reply);
        comprobarV2(editorPayload, "editor cerrado", { efimero: true });
        expect(textoV2(editorPayload)).toMatch(/Bloqueado/);
        expect(filasV2(editorPayload)[0].components.every((b) => b.disabled)).toBe(true);
    });

    test("el editor lleva el índice en 1/X/2, un doble clic no rellena el partido siguiente y otra persona no toca la sesión ajena", async () => {
        const u = jugador();
        const otro = jugador();
        const id = quinielaAbierta({ partidos: 5 });
        const abrir = interaccion(u, { customId: `quiniela_apostar_${id}` });
        await quiniela.handleButton(null, abrir);
        const payload = ultimo(abrir.reply);
        expect(textoV2(payload)).toMatch(/Progreso:\*\* 0\/5/);
        const pickId = idsV2(payload).find((c) => c.startsWith(`quiniela_pick_${id}_1_`));
        const uno = interaccion(u, { customId: pickId });
        await quiniela.handleButton(null, uno);
        comprobarV2(ultimo(uno.update), "pick 1");
        const dos = interaccion(u, { customId: pickId });
        await quiniela.handleButton(null, dos);
        expect(dos.update).toHaveBeenCalled();
        const sesion = editor.obtenerSesion(u, id);
        expect(sesion.pronosticos.slice(0, 3)).toEqual(["1", null, null]);
        expect(sesion.currentIndex).toBe(1);

        const ajena = interaccion(otro, { customId: pickId });
        await quiniela.handleButton(null, ajena);
        expect(ultimo(ajena.reply).content).toMatch(/Sesión no válida/);
        expect(editor.obtenerSesion(u, id).pronosticos.slice(0, 2)).toEqual(["1", null]);
    });

    test("el formulario de la quiniela registra una vez y confirma en V2; cancelar también sale en V2", async () => {
        const u = jugador(1000);
        const id = quinielaAbierta({ partidos: 2 });
        const campos = { getStringSelectValues: () => null, getTextInputValue: (k) => (k === "pronosticos" ? "1X" : "100") };
        const modal = () => interaccion(u, { customId: `quiniela_modal_confirmar_${id}`, fields: campos });
        const uno = modal();
        await quiniela.handleModal(null, uno);
        const registro = ultimo(uno.reply);
        comprobarV2(registro, "quiniela registrada", { efimero: true });
        expect(textoV2(registro)).toMatch(/Quiniela registrada/);
        expect(dinero.efectivo(u)).toBe(900);
        await quiniela.handleModal(null, modal());
        expect(dinero.efectivo(u)).toBe(900);
        expect(db.prepare("SELECT COUNT(*) AS n FROM quiniela_apuestas WHERE user_id = ?").get(u).n).toBe(1);

        const abrir = interaccion(u, { customId: `quiniela_apostar_${id}` });
        await quiniela.handleButton(null, abrir);
        const ed = interaccion(u, { customId: `quiniela_cancelar_${id}` });
        await quiniela.handleButton(null, ed);
        const cancelada = ultimo(ed.update);
        comprobarV2(cancelada, "cancelar quiniela");
        expect(tituloV2(cancelada)).toContain("cancelada");
    });

    test("el refrescar y los botones viejos del editor siguen funcionando con la sesión", async () => {
        const u = jugador();
        const id = quinielaAbierta({ partidos: 5 });
        const abrir = interaccion(u, { customId: `quiniela_apostar_${id}` });
        await quiniela.handleButton(null, abrir);
        const viejo = interaccion(u, { customId: `quiniela_pick_${id}_2` });
        await quiniela.handleButton(null, viejo);
        expect(ultimo(viejo.update).flags & FLAG_V2).toBe(FLAG_V2);
        expect(editor.obtenerSesion(u, id).pronosticos[0]).toBe("2");

        const refrescar = interaccion(u, { customId: "quiniela_refrescar_laliga" });
        await quiniela.handleButton(null, refrescar);
        comprobarV2(ultimo(refrescar.update), "refrescar quiniela");
    });
});
