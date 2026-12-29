// #1260: 🛡️ Pase en /perfil por bloques: Resumen, Niveles, Misiones, Top, Topes e Historial como en la muestra
// aprobada, con ℹ️ privado, sin repetir lo que pinta la imagen y conservando el respaldo sin imagen.
// BD en memoria, sin Discord ni red; incluye el peor caso de componentes, caracteres y customId.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const pase = require("../src/systems/pase/pase");
const { misionesDeHoy } = require("../src/systems/pase/misiones");
const { pantallaPase, EXPLICACION, explicacionDe } = require("../src/paneles/pase");
const paseBotones = require("../src/perfil/pase");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas, titulo } = require("./helpers/v2");
const { fmtNumero } = require("../src/core/formato");

const AHORA = Date.UTC(2026, 11, 20, 12); // temporada 5
const TEMPORADA = pase.temporadaDe(AHORA).numero;
let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});

function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Bosque Encantado",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => null,
    };
}

function interaccion(customId, extra = {}) {
    const respuesta = nuevo("resp");
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe(extra.guildId || nuevo("g"), [miembro(userId)]),
        guildId: extra.guildId || "g",
        channelId: "canal",
        user: { id: userId, username: userId, tag: userId },
        member: { id: userId, roles: { cache: new Map() } },
        message: {
            id: nuevo("msg"),
            flags: FLAG_V2,
            interaction: { user: { id: userId } },
            components: [],
            attachments: [],
        },
        isFromMessage: () => true,
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: respuesta } })),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: respuesta })),
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => ({ id: respuesta })),
        ...extra,
    };
}

function comprobar(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, mentions: payload.allowedMentions }).toEqual({ nombre, mentions: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    expect({ nombre, suma: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, suma: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, id, largo: id.length <= 100 }).toEqual({ nombre, id, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) {
        expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    }
    return payload;
}

function ponerProgreso(g, userId, xp, temporada = TEMPORADA) {
    db.prepare("INSERT OR REPLACE INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(g, temporada, userId, xp);
}

function cobrarNiveles(g, userId, niveles, temporada = TEMPORADA) {
    for (const nivel of niveles) {
        db.prepare("INSERT OR REPLACE INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, ?, ?, ?)").run(
            g,
            temporada,
            userId,
            nivel,
            AHORA,
        );
    }
}

function objeto(nombre) {
    return Number(
        db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES (?, 'x', 'coleccionable')").run(nombre).lastInsertRowid,
    );
}

beforeEach(() => {
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("🛡️ Pase por bloques (#1260)", () => {
    test("Resumen: camino arriba, 🎁 Cobrado y 🔥 Racha separados y sin repetir nivel ni próxima recompensa", async () => {
        const g = nuevo("g-resumen");
        const u = nuevo("u");
        ponerProgreso(g, u, 900); // nivel 3
        cobrarNiveles(g, u, [1, 2, 3]);
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const payload = comprobar(pantallaPase(g, u, "resumen", { ahora: AHORA, guild }), "resumen");
        const meta = metaDe(payload);
        expect(meta).toMatchObject({ tipo: "imagen", etiqueta: "camino del pase" });
        expect(meta.pase).toMatchObject({ titulo: `TEMPORADA ${TEMPORADA + 1}`, actual: 3, inicio: 1 });
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "pase_vista_resumen",
                "pase_vista_niveles",
                "pase_vista_misiones",
                "pase_vista_top",
                "pase_vista_topes",
                "pase_vista_historial",
                "pase_info_resumen",
                `perfil_mas_${u}_${u}`,
            ]),
        );
        expect(ids(payload)).not.toContain("pase_reclamar");
        const resumenBtn = botones(payload).find((b) => b.custom_id === "pase_vista_resumen");
        expect(resumenBtn.style).toBe(1); // Primary

        const ctx = interaccion("pase_vista_resumen", { guild, guildId: g, user: { id: u, username: "Duende" } });
        const prep = await prepararImagen(ctx, payload, { animada: false });
        expect(prep.conImagen).toBe(true);
        comprobar(prep.payload, "resumen con imagen");
        const t = texto(prep.payload);
        expect(t).not.toContain("## 🛡️");
        expect(t).toContain(`### 🎁 Cobrado\n-# **3** niveles · **${fmtNumero(360)}** 🪙`);
        expect(t).toContain("### 🔥 Racha\n-# **0 días** con las tres misiones");
        expect(t).not.toContain("Próxima recompensa");
        expect(t).not.toMatch(/\*\*Nivel \d+\*\*/);
        expect(t).not.toContain("XP del pase");
        expect(t).not.toContain("Lo que ves solo lo ves tú");
        expect(t.indexOf("🎁 Cobrado")).toBeLessThan(t.indexOf("🔥 Racha"));

        const respaldo = comprobar(await meta.sinImagen(), "resumen sin imagen");
        expect(metaDe(respaldo).tipo).toBe("cabecera");
        const tr = texto(respaldo);
        expect(tr).toContain(`## 🛡️ Pase de batalla · temporada ${TEMPORADA + 1}`);
        expect(tr).toContain("**Nivel 3** de 20");
        expect(tr).toContain("### 🎯 Próxima recompensa");
        expect(tr).toContain("### 🎁 Cobrado");
        expect(tr).toContain("### 🔥 Racha");
        expect(ids(respaldo)).toEqual(expect.arrayContaining(["pase_vista_resumen", "pase_info_resumen"]));
        expect(ids(respaldo)).not.toContain("pase_reclamar");
    });

    test("Niveles: dos bloques de 10 con estado, monedas y objeto; la cabecera pone el título", async () => {
        const g = nuevo("g-niveles");
        const u = nuevo("u");
        ponerProgreso(g, u, 300); // nivel 2
        cobrarNiveles(g, u, [1]);
        const idObjeto = objeto("Escudo");
        guildSettings.setSetting(g, "pase.objetos", JSON.stringify({ 5: idObjeto }));
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const payload = comprobar(pantallaPase(g, u, "niveles", { ahora: AHORA, guild }), "niveles");
        expect(metaDe(payload)).toMatchObject({ tipo: "cabecera", usuarioId: u });
        const t = texto(payload);
        expect(t).toContain("-# Cada nivel alcanzado se cobra solo en tu efectivo.");
        expect(t).toContain("### Niveles 1–10");
        expect(t).toContain(`✅ Nivel 1 · ${fmtNumero(80)} 🪙`);
        expect(t).toContain(`🎁 Nivel 2 · ${fmtNumero(120)} 🪙`);
        expect(t).toContain(`🔒 Nivel 3 · ${fmtNumero(160)} 🪙`);
        expect(t).toContain(`🔒 Nivel 5 · ${fmtNumero(240)} 🪙 + 🎒 Escudo`);
        expect(t).toContain("### Niveles 11–20");
        expect(t).toContain(`🔒 Nivel 20 · ${fmtNumero(4500)} 🪙`);
        expect(t).not.toContain("Lo que ves solo lo ves tú");
        expect(ids(payload)).toContain("pase_info_niveles");
        const prep = await prepararImagen(
            interaccion("pase_vista_niveles", { guild, guildId: g, user: { id: u, username: "Duende" } }),
            payload,
        );
        expect(prep.conImagen).toBe(true);
        expect(texto(prep.payload)).not.toContain("## 📜 Niveles");
    });

    test("Misiones: ### 🧩 Hoy con progreso y ### 🏆 Día perfecto con la racha", () => {
        const g = nuevo("g-misiones");
        const u = nuevo("u");
        const [m1] = misionesDeHoy(AHORA);
        pase.registrar(g, u, m1.categoria, m1.meta, AHORA);
        for (const m of misionesDeHoy(AHORA)) pase.registrar(g, u, m.categoria, m.meta, AHORA);
        const payload = comprobar(pantallaPase(g, u, "misiones", { ahora: AHORA }), "misiones");
        const t = texto(payload);
        expect(t).toContain("-# Son 3 al día. Cada una completada da **70 XP** de pase.");
        expect(t).toContain("### 🧩 Hoy");
        expect(t).toMatch(/✅ .+ — \d+\/\d+/);
        expect(t).toContain("### 🏆 Día perfecto");
        expect(t).toContain("✅ **Día perfecto** (las tres misiones): +100 XP");
        expect(t).toMatch(/🔥 \*\*Racha:\*\* 1 día seguidos con las tres \(3 días: \+100 XP · 7 días: \+250 XP\)/);
        expect(ids(payload)).toContain("pase_info_misiones");
        expect(metaDe(payload)).toMatchObject({ tipo: "cabecera", usuarioId: u });
    });

    test("Top: podio en la imagen y el resto desde el 4.º; sin podio o sin imagen salen todos; vacío lo dice", async () => {
        const g = nuevo("g-top");
        const guild = guildDe(
            g,
            [1, 2, 3, 4, 5].map((i) => miembro(`t${i}`, `Pase ${i}`)),
        );
        for (let i = 1; i <= 5; i++) ponerProgreso(g, `t${i}`, 1000 - i * 50);
        const payload = comprobar(pantallaPase(g, "t5", "top", { ahora: AHORA, guild }), "top");
        const meta = metaDe(payload);
        expect(meta).toMatchObject({ tipo: "imagen", etiqueta: "podio" });
        expect(meta.podio[0].filas.map((f) => f.userId)).toEqual(["t1", "t2", "t3"]);
        const t = texto(payload);
        expect(t).toContain("### 📜 Resto del top");
        expect(t).toContain("4. <@t4> · nivel");
        expect(t).toContain("5. <@t5> · nivel");
        expect(t).not.toContain("1. <@t1>");
        expect(t).not.toContain("🥇");
        expect(ids(payload)).toContain("pase_info_top");

        // Sin imagen (fallo del dibujo) salen los diez puestos con la cabecera.
        const respaldo = comprobar(await meta.sinImagen(), "top sin imagen");
        expect(metaDe(respaldo).tipo).toBe("cabecera");
        const tr = texto(respaldo);
        expect(tr).toContain("### 📜 Top del pase");
        expect(tr).toContain("1. <@t1> · nivel");
        expect(tr).toContain("5. <@t5> · nivel");
        expect(tr).not.toContain("Resto del top");

        // Con dos o tres personas no hay bloque vacío de «Resto del top».
        const g2 = nuevo("g-top-corto");
        const guild2 = guildDe(
            g2,
            [1, 2].map((i) => miembro(`c${i}`, `Corto ${i}`)),
        );
        for (let i = 1; i <= 2; i++) ponerProgreso(g2, `c${i}`, 500 - i * 100);
        const corto = comprobar(pantallaPase(g2, "c1", "top", { ahora: AHORA, guild: guild2 }), "top corto");
        expect(metaDe(corto).podio[0].filas).toHaveLength(2);
        expect(texto(corto)).not.toContain("Resto del top");

        // Vacío: sin podio, con cabecera y el aviso de siempre.
        const g3 = nuevo("g-top-vacio");
        const vacio = comprobar(pantallaPase(g3, "nadie", "top", { ahora: AHORA, guild: guildDe(g3) }), "top vacío");
        expect(metaDe(vacio).tipo).toBe("cabecera");
        expect(texto(vacio)).toContain("Todavía nadie tiene XP de pase.");
        expect(texto(vacio)).toContain("sin puesto todavía");
        expect(ids(vacio)).toContain("pase_info_top");
    });

    test("Topes: ### 📊 Topes de hoy con una línea por fuente y sin la explicación larga a la vista", () => {
        const g = nuevo("g-topes");
        const u = nuevo("u");
        for (let i = 0; i < 80; i++) pase.registrar(g, u, "mensaje", 1, AHORA);
        pase.registrar(g, u, "tienda", 1, AHORA);
        const payload = comprobar(pantallaPase(g, u, "topes", { ahora: AHORA }), "topes");
        const t = texto(payload);
        expect(t).toContain("### 📊 Topes de hoy");
        expect(t).toMatch(/🔴 💬 Mensajes: \*\*120 \/ 120\*\* XP · tope alcanzado/);
        expect(t).toMatch(/🟢 🛒 Tienda: \*\*8 \/ 80\*\* XP · quedan 72/);
        expect(t).toContain("🔊 Sonidos");
        expect((t.match(/🟢|🔴/g) || []).length).toBe(Object.keys(pase.CATEGORIAS).length);
        expect(t).not.toContain("La XP de pase de cada categoría tiene un tope diario");
        expect(ids(payload)).toContain("pase_info_topes");
        expect(explicacionDe("topes")).toContain(EXPLICACION);
        expect(explicacionDe("topes")).toContain("tope diario");
    });

    test("Historial: participantes, recompensas y top con el desplegable de otra temporada", async () => {
        const g = nuevo("g-historial");
        const u = nuevo("u");
        const actual = pase.temporadaDe(AHORA).numero;
        const vieja = actual - 2;
        const insertar = db.prepare(
            `INSERT OR REPLACE INTO pase_temporadas
             (guildId, temporada, cerrada_en, participantes, xp_total, nivel_max, reclamados, monedas, top)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        insertar.run(
            g,
            actual - 1,
            AHORA,
            3,
            2350,
            6,
            3,
            360,
            JSON.stringify([
                { userId: "disc-1", xp: 2000, nivel: 6 },
                { userId: "disc-2", xp: 300, nivel: 2 },
                { userId: "disc-3", xp: 50, nivel: 1 },
            ]),
        );
        insertar.run(g, vieja, AHORA, 1, 50, 1, 0, 0, JSON.stringify([{ userId: "disc-1", xp: 50, nivel: 1 }]));
        const payload = comprobar(pantallaPase(g, u, "historial", { ahora: AHORA }), "historial");
        expect(titulo(payload)).toBe("🕰️ Historial de temporadas");
        const t = texto(payload);
        expect(t).toContain(`### 📜 Temporada ${actual}`);
        expect(t).toContain(`👥 **3** participantes · **${fmtNumero(2350)}** XP en total · nivel más alto: **6**`);
        expect(t).toContain(`🎁 **3** recompensas cobradas (**${fmtNumero(360)}** 🪙)`);
        expect(t).toContain("### 🏆 Top de la temporada");
        expect(t).toContain(`🥇 <@disc-1> · nivel 6 (${fmtNumero(2000)} XP)`);
        expect(t).toContain("🥉 <@disc-3> · nivel 1 (50 XP)");
        const menu = selects(payload).find((s) => s.custom_id === "pase_historial_sel");
        expect(menu.options.map((o) => o.value)).toEqual([String(actual - 1), String(vieja)]);
        expect(menu.options.find((o) => o.default).value).toBe(String(actual - 1));

        // Elegir otra temporada refresca la pantalla con sus datos.
        const i = interaccion("pase_historial_sel", { guildId: g, values: [String(vieja)] });
        delete i.deferUpdate;
        delete i.editReply;
        await paseBotones.handleButton(null, i);
        const editado = comprobar(i.update.mock.calls[0][0], "historial otra temporada");
        expect(texto(editado)).toContain(`### 📜 Temporada ${vieja + 1}`);
        expect(texto(editado)).toContain(`**1** participante · **${fmtNumero(50)}** XP en total`);

        // Sin temporadas pasadas: aviso y sin desplegable, pero con todos los botones.
        const sin = comprobar(pantallaPase(nuevo("g-sin-historial"), u, "historial", { ahora: AHORA }), "sin historial");
        expect(texto(sin)).toContain("Todavía no ha acabado ninguna temporada.");
        expect(selects(sin).some((s) => s.custom_id === "pase_historial_sel")).toBe(false);
        expect(ids(sin)).toEqual(expect.arrayContaining(["pase_vista_historial", "pase_info_historial"]));
    });

    test("ℹ️ de las seis vistas responde en privado, se puede pulsar dos veces y no toca el mensaje", async () => {
        const g = nuevo("g-info");
        const u = nuevo("u");
        for (const vista of ["resumen", "niveles", "misiones", "top", "topes", "historial"]) {
            const esperado = explicacionDe(vista);
            expect(esperado).toContain("Lo que ves solo lo ves tú");
            for (let vez = 0; vez < 2; vez++) {
                const i = interaccion(`pase_info_${vista}`, { guildId: g, user: { id: u } });
                await paseBotones.handleButton(null, i);
                expect(i.reply).toHaveBeenCalledTimes(1);
                const p = i.reply.mock.calls[0][0];
                expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
                expect(p.content).toBe(esperado);
                expect(p.allowedMentions).toEqual({ parse: [] });
                expect(i.update).not.toHaveBeenCalled();
            }
        }
    });

    test("ver el pase no cobra ni consume nada, y con el pase desactivado avisa sin botones", async () => {
        const g = nuevo("g-no-cobra");
        const u = nuevo("u");
        ponerProgreso(g, u, 1000);
        cobrarNiveles(g, u, [1]);
        dinero.asegurarCuenta(u);
        db.prepare("UPDATE banco SET enMano = 5000, saldo = 9000 WHERE userId = ?").run(u);
        const antes = { efectivo: dinero.efectivo(u), saldo: dinero.cuenta(u).banco };
        const filasAntes = db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE guildId = ? AND userId = ?").get(g, u).n;
        for (const vista of ["resumen", "niveles", "misiones", "top", "topes", "historial"]) {
            for (const sinDibujo of [false, true]) {
                comprobar(pantallaPase(g, u, vista, { ahora: AHORA, guild: guildDe(g), sinDibujo }), `${vista} sin cobrar`);
            }
        }
        expect(dinero.efectivo(u)).toBe(antes.efectivo);
        expect(dinero.cuenta(u).banco).toBe(antes.saldo);
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE guildId = ? AND userId = ?").get(g, u).n).toBe(filasAntes);

        guildSettings.setSetting(g, "pase.activo", false);
        const apagado = comprobar(pantallaPase(g, u, "resumen", { ahora: AHORA, guild: guildDe(g) }), "pase desactivado");
        expect(texto(apagado)).toContain("El pase de batalla está desactivado");
        expect(texto(apagado)).not.toContain("Nivel");
        expect(ids(apagado)).toHaveLength(0);
    });

    test("peor caso: 20 niveles con objetos largos, top lleno, 25 temporadas, nombres largos y todos los botones", () => {
        const g = nuevo("g-max");
        const u = nuevo("u");
        const objetos = {};
        for (let nivel = 1; nivel <= 20; nivel++) {
            objetos[nivel] = objeto(`${String(nivel).padStart(2, "0")}${"O".repeat(98)}`);
        }
        guildSettings.setSetting(g, "pase.objetos", JSON.stringify(objetos));
        ponerProgreso(g, u, 1e7);
        const idLargo = (i) => `1234567890${String(i).padStart(10, "0")}`;
        for (let i = 1; i <= 10; i++) ponerProgreso(g, idLargo(i), 1e6 - i * 100);
        const insertar = db.prepare(
            `INSERT OR REPLACE INTO pase_temporadas
             (guildId, temporada, cerrada_en, participantes, xp_total, nivel_max, reclamados, monedas, top)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        const topLargo = [1, 2, 3].map((i) => ({ userId: idLargo(i), xp: 999999, nivel: 20 }));
        for (let t = 1; t <= 25; t++) insertar.run(g, t, AHORA, 123456789, 987654321, 20, 20, 987654321, JSON.stringify(topLargo));
        const guild = guildDe(
            g,
            Array.from({ length: 11 }, (_, i) => miembro(i ? idLargo(i) : u, `Nombre largo ${i}`)),
        );
        const vistas = ["resumen", "niveles", "misiones", "top", "topes", "historial"];
        for (const vista of vistas) {
            for (const sinDibujo of [false, true]) {
                const payload = comprobar(pantallaPase(g, u, vista, { ahora: AHORA, guild, sinDibujo }), `${vista} max`);
                for (const boton of vistas) expect(ids(payload)).toContain(`pase_vista_${boton}`);
                expect(ids(payload)).toContain(`pase_info_${vista}`);
            }
        }
        const niveles = texto(pantallaPase(g, u, "niveles", { ahora: AHORA }));
        expect(niveles).toContain("01" + "O".repeat(98));
        expect(niveles).toContain("20" + "O".repeat(98));
        const historialMax = pantallaPase(g, u, "historial", { ahora: AHORA });
        expect(selects(historialMax)[0].options).toHaveLength(25);
        expect(texto(historialMax)).toContain(`### 📜 Temporada 26`);
    });

    test("los botones de mensajes antiguos siguen funcionando y no cobran dos veces", async () => {
        const g = nuevo("g-antiguos");
        const u = nuevo("u");
        ponerProgreso(g, u, 1000);
        dinero.asegurarCuenta(u);
        const antes = dinero.efectivo(u);
        for (const id of ["pase_vista_resumen", "pase_vista_niveles", "pase_vista_top"]) {
            const i = interaccion(id, { guildId: g, user: { id: u, username: u } });
            delete i.deferUpdate;
            delete i.editReply;
            await paseBotones.handleButton(null, i);
            comprobar(i.update.mock.calls[0][0], `antiguo ${id}`);
        }
        for (let vez = 0; vez < 2; vez++) {
            const i = interaccion("pase_reclamar", { guildId: g, user: { id: u, username: u } });
            delete i.deferUpdate;
            delete i.editReply;
            await paseBotones.handleButton(null, i);
            const p = comprobar(i.update.mock.calls[0][0], `reclamar ${vez}`);
            expect(texto(p)).toContain("se cobran solas");
            expect(texto(p)).toContain("### 🎁 Cobrado");
        }
        expect(dinero.efectivo(u)).toBe(antes);
        const raro = interaccion("pase_vista_raro", { guildId: g, user: { id: u } });
        await paseBotones.handleButton(null, raro);
        expect(raro.reply.mock.calls[0][0].content).toMatch(/ya no existe/);
    });
});
