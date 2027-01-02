// 🔊 Sonido de entrada de /voz y ajustes de /paneladmin → 🔊 Sonidos en V2 (#1367). Todo simulado.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const eventos = require("../src/systems/sonidos/eventos");
const admin = require("../src/adminPanel/sonidos");
const { texto, botones, titulo } = require("./helpers/v2");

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
    const respuesta = (i) => texto(i.reply.mock.calls[0][0]);
    const vista = (i) => i.update.mock.calls[0][0];

    test("la pantalla principal tiene sus filas y ajustes, y dice el estado del silencio y del caos", () => {
        const p = admin.buildSonidosHome(G);
        expect(texto(p)).toMatch(/Sin horario de silencio/);
        expect(texto(p)).toMatch(/Modo caos desactivado/);
        expect(botones(p).map((b) => b.custom_id)).toEqual(
            expect.arrayContaining([
                "paneladmin_sonidos_subir",
                "paneladmin_sonidos_probar",
                "paneladmin_sonidos_editar",
                "paneladmin_sonidos_borrar",
                "paneladmin_sonidos_eventos",
                "paneladmin_sonidos_ranking",
                "paneladmin_sonidos_prop",
                "paneladmin_sonidos_ajustes",
            ]),
        );
        guildSettings.setManySettings(G, { "sonidos.silencio_desde": "22:00", "sonidos.silencio_hasta": "08:00" });
        expect(texto(admin.buildSonidosHome(G))).toMatch(/de \*\*22:00\*\* a \*\*08:00\*\* \(hora de Madrid\)/);
        guildSettings.setSetting(G, "sonidos.apagado", true);
        expect(texto(admin.buildSonidosHome(G))).toMatch(/apagados\*\* del todo/);

        const ajustesVista = ctx("paneladmin_sonidos_ajustes");
        return admin.handleSonidosButton(ajustesVista).then(() => {
            const idsAjustes = botones(vista(ajustesVista)).map((b) => b.custom_id);
            expect(idsAjustes).toEqual(
                expect.arrayContaining([
                    "paneladmin_sonidos_horario",
                    "paneladmin_sonidos_fuera",
                    "paneladmin_sonidos_xp",
                    "paneladmin_sonidos_caos",
                ]),
            );
        });
    });

    test("al elegir un sonido se enseña su categoría", async () => {
        nuevo("Gol", "fútbol");
        const i = ctx("paneladmin_sonidos_editar");
        await admin.handleSonidosButton(i);
        expect(texto(vista(i))).toMatch(/🔊 Gol/);
        expect(texto(vista(i))).toMatch(/🏷️ fútbol/);
    });

    test("volumen: el botón abre el formulario con el valor actual y al enviarlo se guarda, con su rango", async () => {
        const id = nuevo("Flojo");
        const abre = ctx(`paneladmin_sonidos_volumen_${id}`);
        expect(await admin.handleSonidosButton(abre)).toBe(true);
        expect(abre.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`paneladmin_sonidos_modal_volumen_${id}`);

        const bien = ctx(`paneladmin_sonidos_modal_volumen_${id}`, { fields: campos({ volumen: "150" }) });
        expect(await admin.handleSonidosModal(bien)).toBe(true);
        expect(respuesta(bien)).toContain("✅ Volumen guardado");
        expect(respuesta(bien)).toContain("**Flojo** suena al 150 %.");
        expect(sonidos.obtener(G, id).volumen).toBe(150);
        const mal = ctx(`paneladmin_sonidos_modal_volumen_${id}`, { fields: campos({ volumen: "500" }) });
        await admin.handleSonidosModal(mal);
        expect(titulo(bien.reply.mock.calls[0][0])).toBe("✅ Volumen guardado");
        expect(respuesta(mal)).toContain("❌ No se pudo guardar el volumen");
        expect(respuesta(mal)).toMatch(/entre 25 y 200/);
        expect(sonidos.obtener(G, id).volumen).toBe(150);
    });

    test("categoría: se pone y se quita con el formulario", async () => {
        const id = nuevo("Memez");
        const pone = ctx(`paneladmin_sonidos_modal_categoria_${id}`, { fields: campos({ categoria: "memes" }) });
        await admin.handleSonidosModal(pone);
        expect(respuesta(pone)).toContain("**Memez** está en «memes».");
        const quita = ctx(`paneladmin_sonidos_modal_categoria_${id}`, { fields: campos({ categoria: "" }) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toContain("**Memez** sin categoría.");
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
        expect(respuesta(asigna)).toContain("**Equipo** solo para <@&r2>, <@&r3>.");
        expect(ajustes.rolesDe(id)).toEqual(["r2", "r3"]);
        const quita = ctx(`paneladmin_sonidos_modal_roles_${id}`, { fields: campos({}, []) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toContain("**Equipo** vuelve a ser de todos.");
        expect(ajustes.rolesDe(id)).toEqual([]);
    });

    test("un sonido que ya no existe se dice en el botón y en el formulario", async () => {
        const boton = ctx("paneladmin_sonidos_volumen_999999");
        await admin.handleSonidosButton(boton);
        expect(titulo(vista(boton))).toBe("❌ Ese sonido ya no existe");
        expect(texto(vista(boton))).toContain("Vuelve a Sonidos para ver la lista actual.");
        const modal = ctx("paneladmin_sonidos_modal_roles_999999", { fields: campos() });
        await admin.handleSonidosModal(modal);
        expect(titulo(modal.reply.mock.calls[0][0])).toBe("❌ Ese sonido ya no existe");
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
        expect(titulo(mal.reply.mock.calls[0][0])).toBe("❌ Horario no válido");
        expect(respuesta(mal)).toMatch(/HH:MM/);
        expect(guildSettings.getSettings(G).sonidos.silencio_desde).toBe("22:00");

        const quita = ctx("paneladmin_sonidos_modal_horario", { fields: campos({ desde: "", hasta: "", apagado: "0" }) });
        await admin.handleSonidosModal(quita);
        expect(respuesta(quita)).toMatch(/Sin horario de silencio/);
    });

    test("eventos: la pantalla lista los eventos, se elige sonido y se puede quitar", async () => {
        const id = nuevo("Fanfarria");
        const pantalla = ctx("paneladmin_sonidos_eventos");
        await admin.handleSonidosButton(pantalla);
        const inicial = vista(pantalla);
        expect(texto(inicial)).toMatch(/Logro desbloqueado/);
        expect(texto(inicial)).toMatch(/Sin sonido asignado/);
        for (const evento of Object.keys(eventos.EVENTOS)) {
            expect(botones(inicial).find((b) => b.custom_id === `paneladmin_sonidos_evento_quitar_${evento}`).disabled).toBe(true);
        }

        const elegir = ctx("paneladmin_sonidos_evento_apuesta_grande");
        await admin.handleSonidosButton(elegir);
        const botonElegir = botones(vista(elegir)).find((b) => b.custom_id === `paneladmin_sonidos_evento_apuesta_grande_elegir_${id}`);
        expect(botonElegir.label).toBe("🎵 Elegir");
        expect(texto(vista(elegir))).toContain("Fanfarria");

        const asigna = ctx(`paneladmin_sonidos_evento_apuesta_grande_elegir_${id}`);
        expect(await admin.handleSonidosButton(asigna)).toBe(true);
        expect(texto(vista(asigna))).toMatch(/✅ \*\*Fanfarria\*\* suena con «💰 Apuesta ganada grande/);
        expect(eventos.asociados(G)).toEqual([{ evento: "apuesta_grande", sonidoId: id, nombre: "Fanfarria" }]);

        const quita = ctx("paneladmin_sonidos_evento_quitar_apuesta_grande");
        await admin.handleSonidosButton(quita);
        expect(eventos.asociados(G)).toEqual([]);
    });

    test("eventos: un sonido borrado entre medias se dice; un evento inventado no hace nada", async () => {
        const borrado = ctx("paneladmin_sonidos_evento_logro_select", { values: ["999999"] });
        await admin.handleSonidosStringSelect(borrado);
        expect(titulo(vista(borrado))).toBe("❌ Ese sonido ya no existe");
        expect(await admin.handleSonidosStringSelect(ctx("paneladmin_sonidos_evento_inventado_select", { values: ["1"] }))).toBe(false);
        expect(await admin.handleSonidosButton(ctx("paneladmin_sonidos_evento_inventado"))).toBe(false);
    });

    test("eventos: el intervalo se guarda como número entero de minutos", async () => {
        const abre = ctx("paneladmin_sonidos_intervalo");
        await admin.handleSonidosButton(abre);
        expect(abre.showModal).toHaveBeenCalled();
        const bien = ctx("paneladmin_sonidos_modal_intervalo", { fields: campos({ minutos: "15" }) });
        await admin.handleSonidosModal(bien);
        expect(respuesta(bien)).toContain("Un evento suena como mucho cada **15** min.");
        expect(guildSettings.getSettings(G).sonidos.eventos_minutos).toBe(15);
        for (const malo of ["", "-1", "abc", "1.5", "2000"]) {
            const mal = ctx("paneladmin_sonidos_modal_intervalo", { fields: campos({ minutos: malo }) });
            await admin.handleSonidosModal(mal);
            expect(titulo(mal.reply.mock.calls[0][0])).toBe("❌ Intervalo no válido");
            expect(respuesta(mal)).toMatch(/Escribe los minutos/);
        }
        expect(guildSettings.getSettings(G).sonidos.eventos_minutos).toBe(15);
    });

    test("más usados: la pantalla enseña el ranking con la vuelta al panel", async () => {
        const id = nuevo("Famoso");
        ajustes.contar(id);
        const i = ctx("paneladmin_sonidos_ranking");
        await admin.handleSonidosButton(i);
        const p = vista(i);
        expect(texto(p)).toContain("**1.** Famoso — 1 vez");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_sonidos_home")).toBeTruthy();
    });
});
