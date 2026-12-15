// ⚙️ Acciones de Opciones en V2 (#860): abrir, orden, categoría, volumen, ranking y avisos.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const control = require("../src/systems/sonidos/control");
const registro = require("../src/panelSonidos/registro");
const menu = require("../src/panelSonidos/opciones/menu");
const enrutador = require("../src/panelSonidos/enrutador");
const { FLAG_V2 } = require("../src/panelSonidos/v2");
const { MessageFlags } = require("discord.js");

const G = "g-opciones-acciones";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));

function interaccion(customId = "", extra = {}) {
    const permisos = extra.permisos ?? { has: (p) => Boolean(extra.admin && p === "Administrator") };
    return {
        guildId: extra.guildId ?? G,
        channelId: extra.channelId ?? "c1",
        customId,
        user: { id: extra.userId ?? "u1", username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            displayName: extra.nombre ?? "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []), permissions: permisos },
        },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: extra.canalBot ?? null } } } },
        message: { id: extra.mensajeId ?? "m1" },
        values: extra.values ?? [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "aviso" })),
        showModal: jest.fn(async () => {}),
        ...extra.overrides,
    };
}

function volumenFake(inicial = 1) {
    let vol = inicial;
    return {
        PASO_VOLUMEN: 0.1,
        volumenGeneral: jest.fn(() => vol),
        cambiarVolumenGeneral: jest.fn((guildId, delta) => {
            vol = Math.round(Math.min(2, Math.max(0.25, vol + delta)) * 100) / 100;
            return vol;
        }),
    };
}

const depsBase = (extra = {}) => ({
    presencia: { actual: () => ({ canalNombre: "Voz general" }) },
    repintado: { repintarCanal: jest.fn(async () => true) },
    sonidos: volumenFake(),
    ...extra,
});

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("acciones de ⚙️ Opciones en V2 (#860)", () => {
    test("snd_op abre el menú privado V2 desde el panel registrado", async () => {
        registro.guardarVista("c1", { pagina: 0, categoria: "", orden: "usados" });
        const deps = depsBase();
        const i = interaccion("snd_op", { admin: true });
        await enrutador.manejar({}, i, deps);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(textos(payload)[0]).toContain("Orden: **más usados primero**");
    });

    test("sin permiso de volumen el aviso aparece dentro del menú; con admin o en su canal no", async () => {
        const fuera = interaccion("snd_op", { voz: "otro", canalBot: "voz" });
        await menu.abrir(fuera, depsBase());
        expect(textos(fuera.reply.mock.calls[0][0])[0]).toContain(control.AVISO_VOLUMEN);

        const admin = interaccion("snd_op", { admin: true });
        await menu.abrir(admin, depsBase());
        expect(textos(admin.reply.mock.calls[0][0])[0]).not.toContain(control.AVISO_VOLUMEN);

        const dentro = interaccion("snd_op", { voz: "voz", canalBot: "voz" });
        await menu.abrir(dentro, depsBase());
        expect(textos(dentro.reply.mock.calls[0][0])[0]).not.toContain(control.AVISO_VOLUMEN);
    });

    test("el botón de orden recorre nombre → uso → fecha conservando categoría y página 0", async () => {
        registro.guardarVista("c1", { pagina: 1, categoria: "", orden: "nombre" });
        const deps = depsBase();
        for (const esperado of ["usados", "fecha", "nombre"]) {
            const i = interaccion("snd_op_orden", { admin: true });
            await menu.manejar({}, i, deps);
            expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "", orden: esperado });
            const payload = i.update.mock.calls[0][0];
            expect(payload.flags).toBe(PRIVADO);
            expect(textos(payload)[0]).toContain(
                `Orden: **${{ usados: "más usados primero", fecha: "más nuevos primero", nombre: "por nombre" }[esperado]}**`,
            );
            const boton = botones(payload).find((b) => b.custom_id === "snd_op_orden");
            expect(boton.label).toBe(
                {
                    usados: "Pasar a por fecha",
                    fecha: "Pasar a por nombre",
                    nombre: "Pasar a por uso",
                }[esperado],
            );
            expect(deps.repintado.repintarCanal).toHaveBeenCalledWith({}, G, "c1");
        }
        expect(deps.repintado.repintarCanal).toHaveBeenCalledTimes(3);
    });

    test("cambiar la categoría conserva el orden y vuelve a la página 0", async () => {
        const id = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Uno', 'x.mp3', 'a', 0)")
            .run(G).lastInsertRowid;
        require("../src/systems/sonidos/ajustes").fijarCategoria(G, id, "memes");
        registro.guardarVista("c1", { pagina: 1, categoria: "memes", orden: "usados" });
        const deps = depsBase();
        const i = interaccion("snd_op_cat", { admin: true, values: ["memes"] });
        await menu.manejar({}, i, deps);
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "memes", orden: "usados" });
        const payload = i.update.mock.calls[0][0];
        expect(textos(payload)[0]).toContain("Categoría: **memes**");
        expect(
            botones(payload)
                .find((b) => b.custom_id === "snd_op_cat")
                .options.find((o) => o.value === "memes").default,
        ).toBe(true);
        expect(deps.repintado.repintarCanal).toHaveBeenCalledWith({}, G, "c1");
    });

    test("elegir Todas o una categoría ya borrada guarda categoría vacía sin tocar el orden", async () => {
        const deps = depsBase();
        registro.guardarVista("c1", { pagina: 1, categoria: "memes", orden: "fecha" });
        const i = interaccion("snd_op_cat", { admin: true, values: ["*"] });
        await menu.manejar({}, i, deps);
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "", orden: "fecha" });

        registro.guardarVista("c1", { pagina: 1, categoria: "memes", orden: "fecha" });
        const borrada = interaccion("snd_op_cat", { admin: true, values: ["ya-no-existe"] });
        await menu.manejar({}, borrada, deps);
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "", orden: "fecha" });
    });

    test("orden y categoría no repintan en MyInstants y lo dicen en el menú", async () => {
        registro.guardarVista("c1", { pagina: 1, categoria: "", orden: "nombre" });
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 60000 });
        const deps = depsBase();
        const i = interaccion("snd_op_orden", { admin: true });
        await menu.manejar({}, i, deps);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 1, orden: "nombre", modo: "myinstants" });
        expect(textos(i.update.mock.calls[0][0])[0]).toContain("Alguien está buscando en MyInstants; prueba en un momento.");

        const categoria = interaccion("snd_op_cat", { admin: true, values: ["memes"] });
        await menu.manejar({}, categoria, deps);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(textos(categoria.update.mock.calls[0][0])[0]).toContain("Alguien está buscando en MyInstants; prueba en un momento.");
    });

    test("orden y categoría con el panel inexistente lo dicen y no repintan ni recrean la fila", async () => {
        registro.olvidar("c1");
        const deps = depsBase();
        const orden = interaccion("snd_op_orden", { admin: true });
        await menu.manejar({}, orden, deps);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(registro.delCanal("c1")).toBeNull();
        expect(textos(orden.update.mock.calls[0][0])[0]).toContain("El panel de /sonidos2 de este canal ya no está");

        const categoria = interaccion("snd_op_cat", { admin: true, values: ["memes"] });
        await menu.manejar({}, categoria, deps);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(registro.delCanal("c1")).toBeNull();
        expect(textos(categoria.update.mock.calls[0][0])[0]).toContain("El panel de /sonidos2 de este canal ya no está");
    });

    test("el volumen cambia al momento, repinta el panel normal y actualiza la barra", async () => {
        const deps = depsBase();
        const subir = interaccion("snd_op_vol_subir", { admin: true });
        await menu.manejar({}, subir, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, 0.1);
        expect(deps.repintado.repintarCanal).toHaveBeenCalledWith({}, G, "c1");
        expect(textos(subir.update.mock.calls[0][0])[0]).toContain("Volumen: 🔊 ▓▓▓▓▓▓░░░░ 110 %");

        const bajar = interaccion("snd_op_vol_bajar", { voz: "voz", canalBot: "voz" });
        await menu.manejar({}, bajar, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, -0.1);
        expect(textos(bajar.update.mock.calls[0][0])[0]).toContain("Volumen: 🔊 ▓▓▓▓▓░░░░░ 100 %");
    });

    test("el volumen sin permiso avisa dentro del menú y no cambia nada", async () => {
        const deps = depsBase();
        const i = interaccion("snd_op_vol_bajar", { voz: "otro", canalBot: "voz" });
        await menu.manejar({}, i, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(textos(i.update.mock.calls[0][0])[0]).toContain(control.AVISO_VOLUMEN);
    });

    test("el volumen respeta los topes 25–200 % del sistema", async () => {
        const OTRO = "g-opciones-topes";
        registro.sustituir(OTRO, "c2", "m2");
        guildSettings.setSetting(OTRO, "sonidos.volumen_general", 200);
        const deps = {
            presencia: { actual: () => null },
            repintado: { repintarCanal: jest.fn(async () => true) },
        };
        const subir = interaccion("snd_op_vol_subir", { guildId: OTRO, admin: true, channelId: "c2" });
        await menu.manejar({}, subir, deps);
        expect(Math.round(sonidos.volumenGeneral(OTRO) * 100)).toBe(200);
        expect(textos(subir.update.mock.calls[0][0])[0]).toContain("200 %");

        guildSettings.setSetting(OTRO, "sonidos.volumen_general", 25);
        const bajar = interaccion("snd_op_vol_bajar", { guildId: OTRO, admin: true, channelId: "c2" });
        await menu.manejar({}, bajar, deps);
        expect(Math.round(sonidos.volumenGeneral(OTRO) * 100)).toBe(25);
        expect(textos(bajar.update.mock.calls[0][0])[0]).toContain("25 %");
    });

    test("el volumen en MyInstants o con el panel inexistente no llama a repintarCanal", async () => {
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 60000 });
        const deps = depsBase();
        const enMi = interaccion("snd_op_vol_subir", { admin: true });
        await menu.manejar({}, enMi, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, 0.1);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(textos(enMi.update.mock.calls[0][0])[0]).toContain("110 %");

        registro.olvidar("c1");
        const sinPanel = interaccion("snd_op_vol_bajar", { admin: true });
        await menu.manejar({}, sinPanel, deps);
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
    });

    test("Más usados abre el ranking V2 y Volver relee el estado del panel", async () => {
        registro.guardarVista("c1", { pagina: 0, categoria: "", orden: "fecha" });
        const deps = depsBase();
        const top = interaccion("snd_op_top", { admin: true });
        await menu.manejar({}, top, deps);
        const ranking = top.update.mock.calls[0][0];
        expect(ranking.flags).toBe(PRIVADO);
        expect(ranking).not.toHaveProperty("content");
        expect(textos(ranking)[0]).toBe("🏆 **Más usados**");

        const volver = interaccion("snd_op_volver", { admin: true });
        await menu.manejar({}, volver, deps);
        const payload = volver.update.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(payload.attachments).toEqual([]);
        expect(textos(payload)[0]).toContain("Orden: **más nuevos primero**");
        expect(botones(payload).find((b) => b.custom_id === "snd_op_orden").label).toBe("Pasar a por nombre");
    });

    test("los botones de Añadir abren sus modales con ids propios", async () => {
        const deps = depsBase();
        const modales = [
            ["snd_op_decir", "snd_modal_decir"],
            ["snd_op_youtube", "snd_modal_yt"],
            ["snd_op_proponer", "snd_modal_proponer"],
        ];
        for (const [accion, modalId] of modales) {
            const i = interaccion(accion, { admin: true });
            await menu.manejar({}, i, deps);
            expect(i.showModal).toHaveBeenCalledTimes(1);
            expect(i.showModal.mock.calls[0][0].toJSON().custom_id).toBe(modalId);
        }
    });

    test("los ids privados de Opciones se atienden sin panel registrado en el canal", async () => {
        registro.olvidar("c1");
        const i = interaccion("snd_op_orden", { admin: true });
        await enrutador.manejar({}, i, depsBase());
        expect(i.update.mock.calls[0][0].flags).toBe(PRIVADO);
        expect(textos(i.update.mock.calls[0][0])[0]).toContain("El panel de /sonidos2 de este canal ya no está");
    });
});
