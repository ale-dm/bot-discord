// 🔊 Sonido de entrada de /conectar y ajustes de /paneladmin → 🔊 Sonidos. Todo simulado.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const eventos = require("../src/systems/sonidos/eventos");
const conectar = require("../src/commands/voz/conectar");
const admin = require("../src/adminPanel/sonidos");

const G = "g-sonidos-paneles";

function nuevo(nombre, categoria) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
}

beforeEach(() => {
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos_eventos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    guildSettings.setManySettings(G, { "sonidos.apagado": false, "sonidos.silencio_desde": "", "sonidos.silencio_hasta": "" });
});
afterEach(() => jest.restoreAllMocks());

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
