// 🔊 Sonidos avanzados, la parte de Discord: el panel de /sonidos (buscar, categorías, aleatorio, más usados, 🔒), lo que pasa al
// pulsar (roles, cooldown, cola), el sonido de entrada de /conectar y los ajustes de /paneladmin → 🔊 Sonidos. Todo simulado.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const eventos = require("../src/systems/sonidos/eventos");
const { leerVista, pantallaSonidos } = require("../src/paneles/sonidos");
const sonidosCmd = require("../src/commands/voz/sonidos");
const conectar = require("../src/commands/voz/conectar");
const admin = require("../src/adminPanel/sonidos");

const G = "g-sonidos-paneles";
let contador = 0;

function nuevo(nombre, categoria) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
}
const botones = (payload) => payload.components.flatMap((f) => f.components.map((b) => b.data));
const etiquetas = (payload) => botones(payload).map((b) => b.label);

beforeEach(() => {
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos_eventos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    guildSettings.setManySettings(G, { "sonidos.apagado": false, "sonidos.silencio_desde": "", "sonidos.silencio_hasta": "" });
});
afterEach(() => jest.restoreAllMocks());

describe("el panel de /sonidos", () => {
    const controles = (p) => p.components.at(-1).components.map((b) => b.data.label);
    const ids = (p) => botones(p).map((b) => b.custom_id);
    const sonidosDe = (p) =>
        botones(p)
            .filter((b) => b.custom_id.startsWith("sonido_play_"))
            .map((b) => b.label);

    test("la última fila es fija: página (si hay más de una), aleatorio, parar, MyInstants y opciones", () => {
        nuevo("Risa");
        expect(controles(pantallaSonidos(G, 0))).toEqual(["🎲 Aleatorio", "⏹️ Parar", "🔎 MyInstants", "⚙️ Opciones"]);
        for (let i = 0; i < 20; i++) nuevo(`Otro ${i}`);
        expect(controles(pantallaSonidos(G, 0))).toEqual(["1/2 ▸", "🎲 Aleatorio", "⏹️ Parar", "🔎 MyInstants", "⚙️ Opciones"]);
        const segunda = botones(pantallaSonidos(G, 1)).find((b) => b.label === "2/2 ▸");
        expect(segunda.custom_id).toBe("sonido_pagina_0");
    });

    test("20 sonidos llenan 4 filas y la fija; con 28 hay 2 páginas y no se pasa de 5 filas ni 25 botones", () => {
        for (let i = 0; i < 28; i++) nuevo(`Meme ${String(i).padStart(2, "0")}`);
        const primera = pantallaSonidos(G, 0);
        expect(primera.components).toHaveLength(5);
        expect(sonidosDe(primera)).toHaveLength(20);
        expect(ids(primera)).toHaveLength(25);
        expect(new Set(ids(primera)).size).toBe(ids(primera).length);
        expect(primera.components.every((f) => f.components.length <= 5)).toBe(true);
        const segunda = pantallaSonidos(G, 1);
        expect(sonidosDe(segunda)).toHaveLength(8);
        expect(controles(segunda)).toContain("2/2 ▸");
    });

    test("con una sola página no sale el botón de página", () => {
        nuevo("Uno");
        expect(ids(pantallaSonidos(G, 0)).some((id) => id.startsWith("sonido_pagina_"))).toBe(false);
    });

    test("cada orden coloca los sonidos a su manera y lo dice al pie; el de por defecto es el nombre", () => {
        const [zeta, alfa, media] = [nuevo("Zeta"), nuevo("Alfa"), nuevo("Media")];
        const poner = db.prepare("UPDATE sonidos SET reproducciones = ?, creado_en = ? WHERE id = ?");
        poner.run(9, 1, zeta);
        poner.run(1, 2, alfa);
        poner.run(5, 3, media);
        // El orden por uso se guarda por semanas: se olvida lo calculado en los tests anteriores.
        db.prepare("DELETE FROM sonido_orden WHERE guildId = ?").run(G);
        const ver = (orden) => pantallaSonidos(G, 0, { orden });
        expect(sonidosDe(ver(undefined))).toEqual(["🔊 Alfa", "🔊 Media", "🔊 Zeta"]);
        expect(sonidosDe(ver("usados"))).toEqual(["🔊 Zeta", "🔊 Media", "🔊 Alfa"]);
        expect(sonidosDe(ver("nombre"))).toEqual(["🔊 Alfa", "🔊 Media", "🔊 Zeta"]);
        expect(sonidosDe(ver("fecha"))).toEqual(["🔊 Media", "🔊 Alfa", "🔊 Zeta"]);
        expect(ver(undefined).embeds[0].data.footer.text).toMatch(/3 sonidos · por nombre$/);
        expect(ver("inventado").embeds[0].data.footer.text).toMatch(/3 sonidos · por nombre$/);
    });

    test("con categorías tampoco hay menú: siguen 20 por página y la vista viaja en la fila fija", () => {
        for (let i = 0; i < 21; i++) nuevo(`Meme ${String(i).padStart(2, "0")}`, "memes");
        nuevo("Suelto");
        const p = pantallaSonidos(G, 0);
        expect(ids(p).some((id) => id.startsWith("sonido_categoria"))).toBe(false);
        expect(sonidosDe(p)).toHaveLength(20);

        const memes = pantallaSonidos(G, 0, { categoria: "memes", orden: "nombre" });
        expect(sonidosDe(memes)).toHaveLength(20);
        expect(memes.embeds[0].data.footer.text).toMatch(/categoría «memes» · por nombre$/);
        expect(ids(memes)).toContain("sonido_pagina_1|memes|nombre");
        expect(ids(memes)).toContain("sonido_menu|0|memes|nombre");
    });

    test("la vista se lee del menú de opciones y de la fila fija; la de los paneles antiguos se conserva", () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const p = pantallaSonidos(G, 1, { orden: "fecha" });
        expect(leerVista(p.components.map((c) => c.toJSON()))).toEqual({ pagina: 1, categoria: "", orden: "fecha" });
        expect(leerVista([{ components: [{ custom_id: "sonido_fila|normal|1|memes|nombre" }] }])).toEqual({
            pagina: 1,
            categoria: "memes",
            orden: "nombre",
        });
        expect(leerVista([{ components: [{ custom_id: "sonido_pagina_2|memes|usados" }] }])).toEqual({
            pagina: 0,
            categoria: "memes",
            orden: "usados",
        });
    });

    test("los sonidos con roles llevan 🔒", () => {
        const id = nuevo("Interno");
        nuevo("Abierto");
        ajustes.fijarRoles(id, ["r1"]);
        expect(etiquetas(pantallaSonidos(G, 0))).toEqual(expect.arrayContaining(["🔒 Interno", "🔊 Abierto"]));
    });

    test("sin ningún sonido en el servidor queda la fila fija, sin página", () => {
        expect(etiquetas(pantallaSonidos(G, 0))).toEqual(["🎲 Aleatorio", "⏹️ Parar", "🔎 MyInstants", "⚙️ Opciones"]);
    });
});

describe("pulsar en /sonidos", () => {
    function interaccion(
        customId,
        { member = { voice: { channel: null }, roles: { cache: new Set() } }, admin: esAdmin = false, extra = {} } = {},
    ) {
        return {
            customId,
            guildId: G,
            member,
            memberPermissions: { has: () => esAdmin },
            user: { id: `persona${++contador}`, tag: "p#1" },
            values: [],
            reply: jest.fn(async () => {}),
            update: jest.fn(async () => {}),
            deferReply: jest.fn(async () => {}),
            deferUpdate: jest.fn(async () => {}),
            followUp: jest.fn(async () => ({ id: "aviso" })),
            deleteReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
            showModal: jest.fn(async () => {}),
            isStringSelectMenu: () => customId.startsWith("sonido_categoria"),
            ...extra,
        };
    }
    const sonar = (impl) =>
        jest.spyOn(sonidos, "reproducir").mockImplementation(impl ?? (async (g, c, s, d) => (d.alEmpezar(), { ok: true })));

    test("el menú de categorías filtra desde la primera página, y «Todas» quita el filtro", async () => {
        nuevo("Meme", "memes");
        nuevo("Otro");
        const i = interaccion("sonido_categoria", { extra: { values: ["memes"] } });
        await sonidosCmd.handleButton({}, i);
        expect(etiquetas(i.update.mock.calls[0][0])).toContain("🔊 Meme");
        expect(etiquetas(i.update.mock.calls[0][0])).not.toContain("🔊 Otro");
        const todas = interaccion("sonido_categoria", { extra: { values: ["*"] } });
        await sonidosCmd.handleButton({}, todas);
        expect(etiquetas(todas.update.mock.calls[0][0])).toEqual(expect.arrayContaining(["🔊 Meme", "🔊 Otro"]));
    });

    test("el botón de orden repinta el panel desde la primera página, y la categoría se conserva", async () => {
        nuevo("Gol", "fútbol");
        nuevo("Otro");
        const i = interaccion("sonido_orden|nombre|fútbol");
        await sonidosCmd.handleButton({}, i);
        const panel = i.update.mock.calls[0][0];
        expect(etiquetas(panel)).toContain("🔊 Gol");
        expect(etiquetas(panel)).not.toContain("🔊 Otro");
        expect(panel.embeds[0].data.footer.text).toMatch(/categoría «fútbol» · por nombre$/);
    });

    test("⚙️ Opciones se abre en privado, sin cambiar el panel público, y sin orden ni categoría", async () => {
        nuevo("Risa");
        const i = interaccion("sonido_menu|0||nombre");
        await sonidosCmd.handleButton({}, i);
        expect(i.update).not.toHaveBeenCalled();
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(64);
        expect(payload.content).toMatch(/Opciones de sonidos/);
        const botones = payload.components.flatMap((f) => f.components.map((b) => b.data));
        expect(botones.map((b) => b.label)).toEqual([
            "🚪 Mi entrada",
            "⭐ Mis favoritos",
            "👂 Escuchar en privado",
            "🏆 Más usados",
            "🔉 -10 %",
            "🔊 +10 %",
            "🗣️ Decir",
            "📺 YouTube",
            "📁 Proponer archivo",
        ]);
        expect(botones.map((b) => b.custom_id)).not.toContain("sonido_orden");
        expect(new Set(botones.map((b) => b.custom_id)).size).toBe(botones.length);
    });

    test("los botones antiguos de opciones y la fila de controles siguen contestando", async () => {
        nuevo("Risa");
        const antiguo = interaccion("sonido_opciones");
        await sonidosCmd.handleButton({}, antiguo);
        expect(antiguo.reply.mock.calls[0][0].flags).toBe(64);
        const fila = interaccion("sonido_fila|normal|0||nombre");
        await sonidosCmd.handleButton({}, fila);
        expect(etiquetas(fila.update.mock.calls[0][0])).toEqual(expect.arrayContaining(["🔊 Risa", "⚙️ Opciones"]));
    });

    test("🏆 enseña los más usados en privado, nunca en el panel público", async () => {
        const id = nuevo("Famoso");
        ajustes.contar(id);
        ajustes.contar(id);
        const i = interaccion("sonido_ranking|0||usados");
        await sonidosCmd.handleButton({}, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply.mock.calls[0][0].flags).toBe(64);
        expect(i.reply.mock.calls[0][0].content).toMatch(/\*\*1\.\*\* Famoso — 2 veces/);
    });

    test("🎲 toca uno al azar de los que puede usar, y con la lista vacía avisa en vez de fallar", async () => {
        const vacio = interaccion("sonido_azar");
        await sonidosCmd.handleButton({}, vacio);
        expect(vacio.reply.mock.calls[0][0].content).toMatch(/Todavía no hay sonidos/);

        const [a, b] = [nuevo("Abierto"), nuevo("Cerrado")];
        ajustes.fijarRoles(b, ["r1"]);
        const reproducir = sonar();
        for (let n = 0; n < 5; n++) {
            await sonidosCmd.handleButton({}, interaccion("sonido_azar"));
        }
        expect(reproducir).toHaveBeenCalledTimes(5);
        expect(reproducir.mock.calls.every((c) => c[2].id === a)).toBe(true); // el 🔒 no sale a quien no tiene el rol
    });

    test("un sonido con roles avisa en privado a quien no los tiene, y suena a quien sí", async () => {
        const id = nuevo("Equipo");
        ajustes.fijarRoles(id, ["rol-a", "rol-b"]);
        const reproducir = sonar();
        const sin = interaccion(`sonido_play_${id}`);
        await sonidosCmd.handleButton({}, sin);
        expect(sin.reply.mock.calls[0][0].content).toBe("🔒 Ese sonido es solo para <@&rol-a>, <@&rol-b>.");
        expect(sin.deferUpdate).not.toHaveBeenCalled();
        expect(reproducir).not.toHaveBeenCalled();

        const con = interaccion(`sonido_play_${id}`, {
            member: { voice: { channel: { name: "General" } }, roles: { cache: new Set(["rol-b"]) } },
        });
        await sonidosCmd.handleButton({}, con);
        expect(reproducir).toHaveBeenCalledTimes(1);
        expect(con.followUp).not.toHaveBeenCalled();
    });

    test("se pueden pedir seguidos, sin espera ni cola (#743)", async () => {
        const id = nuevo("Seguido");
        const reproducir = sonar();
        const primera = interaccion(`sonido_play_${id}`);
        await sonidosCmd.handleButton({}, primera);
        const otra = interaccion(`sonido_play_${id}`);
        otra.user = primera.user;
        await sonidosCmd.handleButton({}, otra);
        expect(otra.reply).not.toHaveBeenCalled();
        expect(reproducir).toHaveBeenCalledTimes(2);
    });

    test("un sonido que no se puede tocar lo dice en privado", async () => {
        const id = nuevo("Fallido");
        sonar(async () => ({ ok: false, motivo: "Entra en un canal de voz." }));
        const i = interaccion(`sonido_play_${id}`);
        await sonidosCmd.handleButton({}, i);
        expect(i.followUp).toHaveBeenCalledWith(expect.objectContaining({ content: "❌ Entra en un canal de voz." }));
    });

    test("👂 Escuchar en privado manda el audio aquí sin sonar ni contar, y respeta los roles (#757)", async () => {
        const id = nuevo("Privado");
        const cerrado = nuevo("Solo rol");
        ajustes.fijarRoles(cerrado, ["r1"]);
        const previo = process.env.SONIDOS_DIR;
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "oir-"));
        process.env.SONIDOS_DIR = dir;
        try {
            const ruta = sonidos.rutaDe(sonidos.obtener(G, id));
            fs.mkdirSync(path.dirname(ruta), { recursive: true });
            fs.writeFileSync(ruta, Buffer.from("mp3"));
            const reproducir = jest.spyOn(sonidos, "reproducir");
            const abrir = interaccion("sonido_oir");
            await sonidosCmd.handleButton({}, abrir);
            const menu = abrir.reply.mock.calls[0][0].components[0].components[0];
            expect(menu.data.custom_id).toBe("sonido_oir_select");
            expect(menu.options.map((o) => o.data.label)).toEqual(["Privado"]);

            const elegir = interaccion("sonido_oir_select", { extra: { values: [String(id)] } });
            await sonidosCmd.handleButton({}, elegir);
            expect(elegir.update.mock.calls[0][0].files).toHaveLength(1);
            expect(reproducir).not.toHaveBeenCalled();
            expect(sonidos.obtener(G, id).reproducciones).toBe(0);

            const prohibido = interaccion("sonido_oir_select", { extra: { values: [String(cerrado)] } });
            await sonidosCmd.handleButton({}, prohibido);
            expect(prohibido.reply.mock.calls[0][0].content).toMatch(/no lo puedes usar/);
            expect(prohibido.update).not.toHaveBeenCalled();
        } finally {
            if (previo === undefined) delete process.env.SONIDOS_DIR;
            else process.env.SONIDOS_DIR = previo;
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });

    test("🔉 y 🔊 cambian el volumen general al momento sin tocar el volumen guardado (#755)", async () => {
        const id = nuevo("Suave");
        ajustes.fijarVolumen(G, id, "150");
        const cambiar = jest.spyOn(sonidos, "cambiarVolumenGeneral").mockReturnValueOnce(1.1).mockReturnValueOnce(1);
        const subir = interaccion("sonido_vol_subir");
        await sonidosCmd.handleButton({}, subir);
        expect(cambiar).toHaveBeenCalledWith(G, 0.1);
        expect(subir.reply.mock.calls[0][0].content).toMatch(/110 %/);
        const bajar = interaccion("sonido_vol_bajar");
        await sonidosCmd.handleButton({}, bajar);
        expect(cambiar).toHaveBeenCalledWith(G, -0.1);
        expect(bajar.reply.mock.calls[0][0].content).toMatch(/100 %/);
        expect(sonidos.obtener(G, id).volumen).toBe(150);
    });
});

describe("/conectar con sonido de entrada (#301)", () => {
    const interaccion = (sonido, canal = { id: "c1", name: "General" }) => ({
        guildId: G,
        user: { id: "ana" },
        member: { voice: { channel: canal }, roles: { cache: new Set() } },
        options: { getChannel: () => canal, getString: () => sonido, getInteger: () => null },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    });
    const entrar = () =>
        jest
            .spyOn(require("../src/systems/presencia"), "conectar")
            .mockResolvedValue({ ok: true, canal: "General", expira: Date.now() + 60000 });

    test("la opción sonido admite autocompletado con los sonidos que encajan", async () => {
        nuevo("Gol");
        nuevo("Golazo");
        nuevo("Risa");
        expect(conectar.data.options.find((o) => o.name === "sonido").toJSON().autocomplete).toBe(true);
        const respond = jest.fn(async () => {});
        await conectar.autocomplete({}, { guildId: G, options: { getFocused: () => "gol" }, respond });
        expect(respond.mock.calls[0][0].map((o) => o.name)).toEqual(["Gol", "Golazo"]);
        expect(typeof respond.mock.calls[0][0][0].value).toBe("string");
    });

    test("el autocompletado nunca pasa de las 25 opciones de Discord", async () => {
        for (let i = 0; i < 30; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const respond = jest.fn(async () => {});
        await conectar.autocomplete({}, { guildId: G, options: { getFocused: () => "" }, respond });
        expect(respond.mock.calls[0][0]).toHaveLength(25);
    });

    test("sin sonido, entra sin tocar nada; con sonido, lo toca una vez sin cola y sin esperar a que acabe", async () => {
        entrar();
        const reproducir = jest.spyOn(sonidos, "reproducir").mockResolvedValue({ ok: true });
        await conectar.run(null, interaccion(null));
        expect(reproducir).not.toHaveBeenCalled();

        const id = nuevo("Entrada");
        const i = interaccion(String(id));
        await conectar.run(null, i);
        expect(reproducir).toHaveBeenCalledTimes(1);
        expect(reproducir).toHaveBeenCalledWith(G, null, expect.objectContaining({ id }), expect.objectContaining({ soloSiLibre: true }));
        expect(i.editReply.mock.calls[0][0].content).toMatch(/Conectado a \*\*General\*\*/);
    });

    test("si el sonido ya no existe, no se puede tocar o es de otros roles, la conexión sigue igual y se avisa", async () => {
        entrar();
        const reproducir = jest.spyOn(sonidos, "reproducir").mockResolvedValue({ ok: false, motivo: "silencio" });
        const roto = interaccion("999999");
        await conectar.run(null, roto);
        expect(roto.editReply.mock.calls[0][0].content).toMatch(/Conectado.*Ese sonido ya no existe/s);

        const cerrado = nuevo("Cerrado");
        ajustes.fijarRoles(cerrado, ["r1"]);
        const sinRol = interaccion(String(cerrado));
        await conectar.run(null, sinRol);
        expect(sinRol.editReply.mock.calls[0][0].content).toMatch(/Conectado.*solo para algunos roles/s);
        expect(reproducir).not.toHaveBeenCalled();

        const normal = nuevo("Normal");
        const i = interaccion(String(normal));
        await conectar.run(null, i);
        await Promise.resolve();
        expect(i.editReply.mock.calls[0][0].content).toMatch(/Conectado/); // el motivo del fallo solo va al log
    });
});

describe("ajustes de /paneladmin → 🔊 Sonidos", () => {
    const ctx = (customId, extra = {}) => ({
        customId,
        guildId: G,
        user: { id: "admin", tag: "admin#1" },
        values: [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });
    const campos = (valores = {}, roles = []) => ({
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "0",
        getSelectedRoles: () => new Map(roles.map((r) => [r, {}])),
    });
    const respuesta = (i) => i.reply.mock.calls[0][0].content;

    test("la pantalla principal tiene horario, eventos, más usados y propuestas, y dice el estado del silencio", () => {
        const p = admin.buildSonidosHome(G);
        expect(p.components[1].components.map((b) => b.data.custom_id)).toEqual([
            "paneladmin_sonidos_horario",
            "paneladmin_sonidos_eventos",
            "paneladmin_sonidos_ranking",
            "paneladmin_sonidos_fuera",
            "paneladmin_sonidos_prop",
        ]);
        expect(p.embeds[0].data.description).toMatch(/Sin horario de silencio/);
        guildSettings.setManySettings(G, { "sonidos.silencio_desde": "22:00", "sonidos.silencio_hasta": "08:00" });
        expect(admin.buildSonidosHome(G).embeds[0].data.description).toMatch(/de \*\*22:00\*\* a \*\*08:00\*\* \(hora de Madrid\)/);
        guildSettings.setSetting(G, "sonidos.apagado", true);
        expect(admin.buildSonidosHome(G).embeds[0].data.description).toMatch(/apagados\*\* del todo/);
    });

    test("la lista del panel enseña la categoría de cada sonido", () => {
        nuevo("Gol", "fútbol");
        expect(admin.buildSonidosHome(G).embeds[0].data.description).toMatch(/🔊 Gol · 🏷️ fútbol/);
    });

    test("volumen: el botón abre el formulario con el valor actual y al enviarlo se guarda, con su rango", async () => {
        const id = nuevo("Flojo");
        const abre = ctx(`paneladmin_sonidos_volumen_${id}`);
        expect(await admin.handleSonidosButton(abre)).toBe(true);
        expect(abre.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`paneladmin_sonidos_modal_volumen_${id}`);

        const bien = ctx(`paneladmin_sonidos_modal_volumen_${id}`, { fields: campos({ volumen: "150" }) });
        expect(await admin.handleSonidosModal(bien)).toBe(true);
        expect(respuesta(bien)).toBe("✅ **Flojo** suena al 150 %.");
        expect(sonidos.obtener(G, id).volumen).toBe(150);
        const mal = ctx(`paneladmin_sonidos_modal_volumen_${id}`, { fields: campos({ volumen: "500" }) });
        await admin.handleSonidosModal(mal);
        expect(respuesta(mal)).toMatch(/^❌ El volumen es un número entero entre 25 y 200/);
        expect(sonidos.obtener(G, id).volumen).toBe(150);
    });

    test("categoría: se pone y se quita con el formulario", async () => {
        const id = nuevo("Memez");
        const pone = ctx(`paneladmin_sonidos_modal_categoria_${id}`, { fields: campos({ categoria: "memes" }) });
        await admin.handleSonidosModal(pone);
        expect(respuesta(pone)).toBe("✅ **Memez** está en «memes».");
        const quita = ctx(`paneladmin_sonidos_modal_categoria_${id}`, { fields: campos({ categoria: "" }) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toBe("✅ **Memez** sin categoría.");
        expect(sonidos.obtener(G, id).categoria).toBeNull();
    });

    test("roles: el formulario enseña los actuales y al enviarlo se asignan o se quitan", async () => {
        const id = nuevo("Equipo");
        ajustes.fijarRoles(id, ["r1"]);
        const abre = ctx(`paneladmin_sonidos_roles_${id}`);
        await admin.handleSonidosButton(abre);
        const selector = abre.showModal.mock.calls[0][0].toJSON().components[0].component;
        expect(selector.default_values).toEqual([{ id: "r1", type: "role" }]);

        const asigna = ctx(`paneladmin_sonidos_modal_roles_${id}`, { fields: campos({}, ["r2", "r3"]) });
        await admin.handleSonidosModal(asigna);
        expect(respuesta(asigna)).toBe("✅ **Equipo** solo para <@&r2>, <@&r3>.");
        expect(ajustes.rolesDe(id)).toEqual(["r2", "r3"]);
        const quita = ctx(`paneladmin_sonidos_modal_roles_${id}`, { fields: campos({}, []) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toBe("✅ **Equipo** vuelve a ser de todos.");
        expect(ajustes.rolesDe(id)).toEqual([]);
    });

    test("un sonido que ya no existe se dice en el botón y en el formulario", async () => {
        const boton = ctx("paneladmin_sonidos_volumen_999999");
        await admin.handleSonidosButton(boton);
        expect(boton.update.mock.calls[0][0].content).toBe("Ese sonido ya no existe.");
        const modal = ctx("paneladmin_sonidos_modal_roles_999999", { fields: campos() });
        await admin.handleSonidosModal(modal);
        expect(respuesta(modal)).toBe("❌ Ese sonido ya no existe.");
    });

    test("horario: guarda las dos horas y el interruptor; con horas mal escritas no cambia nada", async () => {
        const abre = ctx("paneladmin_sonidos_horario");
        await admin.handleSonidosButton(abre);
        expect(abre.showModal.mock.calls[0][0].toJSON().custom_id).toBe("paneladmin_sonidos_modal_horario");

        const bien = ctx("paneladmin_sonidos_modal_horario", { fields: campos({ desde: "22:00", hasta: "8:00", apagado: "0" }) });
        await admin.handleSonidosModal(bien);
        expect(respuesta(bien)).toMatch(/de \*\*22:00\*\* a \*\*08:00\*\*/);
        expect(guildSettings.getSettings(G).sonidos).toMatchObject({ silencio_desde: "22:00", silencio_hasta: "08:00", apagado: false });

        const apaga = ctx("paneladmin_sonidos_modal_horario", { fields: campos({ desde: "22:00", hasta: "08:00", apagado: "1" }) });
        await admin.handleSonidosModal(apaga);
        expect(guildSettings.getSettings(G).sonidos).toMatchObject({ silencio_desde: "22:00", apagado: true }); // el horario se conserva

        const mal = ctx("paneladmin_sonidos_modal_horario", { fields: campos({ desde: "99:00", hasta: "08:00" }) });
        await admin.handleSonidosModal(mal);
        expect(respuesta(mal)).toMatch(/^❌ Escribe las dos horas como HH:MM/);
        expect(guildSettings.getSettings(G).sonidos.silencio_desde).toBe("22:00");

        const quita = ctx("paneladmin_sonidos_modal_horario", { fields: campos({ desde: "", hasta: "", apagado: "0" }) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toMatch(/Sin horario de silencio/);
    });

    test("eventos: la pantalla lista los eventos, se elige sonido con un menú paginado y se puede quitar", async () => {
        const id = nuevo("Fanfarria");
        const pantalla = ctx("paneladmin_sonidos_eventos");
        await admin.handleSonidosButton(pantalla);
        const inicial = pantalla.update.mock.calls[0][0];
        expect(inicial.embeds[0].data.description).toMatch(/Logro desbloqueado: sin sonido/);
        expect(inicial.components[1].components.every((b) => b.data.disabled)).toBe(true); // nada que quitar

        const elegir = ctx("paneladmin_sonidos_evento_apuesta_grande");
        await admin.handleSonidosButton(elegir);
        const menu = elegir.update.mock.calls[0][0].components[0].components[0];
        expect(menu.data.custom_id).toBe("paneladmin_sonidos_evento_apuesta_grande_select");
        expect(menu.options.map((o) => o.data.label)).toEqual(["Fanfarria"]);

        const asigna = ctx("paneladmin_sonidos_evento_apuesta_grande_select", { values: [String(id)] });
        expect(await admin.handleSonidosStringSelect(asigna)).toBe(true);
        expect(asigna.update.mock.calls[0][0].content).toMatch(/✅ \*\*Fanfarria\*\* suena con «💰 Apuesta ganada grande/);
        expect(eventos.asociados(G)).toEqual([{ evento: "apuesta_grande", sonidoId: id, nombre: "Fanfarria" }]);

        const quita = ctx("paneladmin_sonidos_evento_quitar_apuesta_grande");
        await admin.handleSonidosButton(quita);
        expect(eventos.asociados(G)).toEqual([]);
    });

    test("eventos: un sonido borrado entre medias se dice; un evento inventado no hace nada", async () => {
        const borrado = ctx("paneladmin_sonidos_evento_logro_select", { values: ["999999"] });
        await admin.handleSonidosStringSelect(borrado);
        expect(borrado.update.mock.calls[0][0].content).toBe("Ese sonido ya no existe.");
        expect(await admin.handleSonidosStringSelect(ctx("paneladmin_sonidos_evento_inventado_select", { values: ["1"] }))).toBe(false);
        expect(await admin.handleSonidosButton(ctx("paneladmin_sonidos_evento_inventado"))).toBe(false);
    });

    test("eventos: el intervalo se guarda como número entero de minutos", async () => {
        const abre = ctx("paneladmin_sonidos_intervalo");
        await admin.handleSonidosButton(abre);
        expect(abre.showModal).toHaveBeenCalled();
        const bien = ctx("paneladmin_sonidos_modal_intervalo", { fields: campos({ minutos: "15" }) });
        await admin.handleSonidosModal(bien);
        expect(respuesta(bien)).toBe("✅ Un evento suena como mucho cada 15 min.");
        expect(guildSettings.getSettings(G).sonidos.eventos_minutos).toBe(15);
        for (const malo of ["", "-1", "abc", "1.5", "2000"]) {
            const mal = ctx("paneladmin_sonidos_modal_intervalo", { fields: campos({ minutos: malo }) });
            await admin.handleSonidosModal(mal);
            expect(respuesta(mal)).toMatch(/^❌ Escribe los minutos/);
        }
        expect(guildSettings.getSettings(G).sonidos.eventos_minutos).toBe(15);
    });

    test("más usados: la pantalla enseña el ranking con la vuelta al panel", async () => {
        const id = nuevo("Famoso");
        ajustes.contar(id);
        const i = ctx("paneladmin_sonidos_ranking");
        await admin.handleSonidosButton(i);
        const p = i.update.mock.calls[0][0];
        expect(p.embeds[0].data.description).toBe("**1.** Famoso — 1 vez");
        expect(p.components[0].components[0].data.custom_id).toBe("paneladmin_sonidos_home");
    });
});
