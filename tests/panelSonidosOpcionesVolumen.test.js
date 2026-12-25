// 🔊 Volumen exacto en ⚙️ Opciones del panel de sonidos (#852): desplegable, «Otro valor…», permisos y límites.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const control = require("../src/systems/sonidos/control");
const registro = require("../src/panelSonidos/registro");
const menu = require("../src/panelSonidos/opciones/menu");
const enrutador = require("../src/panelSonidos/enrutador");
const { pantallaMenu } = require("../src/panelSonidos/opciones/menu");
const { FLAG_V2 } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-opciones-volumen";
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const controles = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));
const selectorVolumen = (payload) => controles(payload).find((c) => c.custom_id === "snd_op_vol_sel");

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
        fields: { getTextInputValue: (id) => extra.campos?.[id] ?? "" },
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
    ajustes: { categorias: () => [] },
    repintado: { repintarCanal: jest.fn(async () => true) },
    sonidos: volumenFake(),
    ...extra,
});

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    guildSettings.invalidarAjustes(G);
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("volumen exacto en ⚙️ Opciones (#852)", () => {
    test("el desplegable ofrece 25–200 % y «Otro valor…», con el actual marcado y ninguno si no está", () => {
        const conCien = pantallaMenu(G, { vista: {} }, depsBase());
        const selector = selectorVolumen(conCien);
        expect(selector.options.map((o) => o.label)).toEqual(["25 %", "50 %", "75 %", "100 %", "125 %", "150 %", "200 %", "Otro valor…"]);
        expect(selector.options.map((o) => o.value)).toEqual(["25", "50", "75", "100", "125", "150", "200", "otro"]);
        expect(selector.options.filter((o) => o.default).map((o) => o.value)).toEqual(["100"]);

        const cientoDiez = pantallaMenu(G, { vista: {} }, depsBase({ sonidos: { volumenGeneral: () => 1.1 } }));
        expect(selectorVolumen(cientoDiez).options.some((o) => o.default)).toBe(false);
        expect(textos(cientoDiez)[0]).toContain("110 %");

        const cuenta = contarLimites(conCien);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });

    test("elegir un porcentaje cambia el volumen al momento, repinta el panel y lo marca en el menú", async () => {
        const deps = depsBase();
        const i = interaccion("snd_op_vol_sel", { admin: true, values: ["150"] });
        await menu.manejar({}, i, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, 0.5);
        expect(deps.repintado.repintarCanal).toHaveBeenCalledWith({}, G, "c1");
        const payload = i.update.mock.calls[0][0];
        expect(textos(payload)[0]).toContain("150 %");
        expect(
            selectorVolumen(payload)
                .options.filter((o) => o.default)
                .map((o) => o.value),
        ).toEqual(["150"]);
    });

    test("el porcentaje elegido se guarda como entero en los ajustes del servidor", async () => {
        const deps = { presencia: { actual: () => null }, repintado: { repintarCanal: jest.fn(async () => true) } };
        const i = interaccion("snd_op_vol_sel", { admin: true, values: ["75"] });
        await menu.manejar({}, i, deps);
        expect(sonidos.volumenGeneral(G)).toBe(0.75);
        expect(db.prepare("SELECT value FROM guild_settings WHERE guildId = ? AND key = 'sonidos.volumen_general'").get(G).value).toBe(
            "75",
        );
    });

    test("«Otro valor…» abre el modal snd_modal_vol y sin permiso avisa sin abrirlo", async () => {
        const deps = depsBase();
        const admin = interaccion("snd_op_vol_sel", { admin: true, values: ["otro"] });
        await menu.manejar({}, admin, deps);
        expect(admin.showModal).toHaveBeenCalledTimes(1);
        const m = admin.showModal.mock.calls[0][0].toJSON();
        expect(m.custom_id).toBe("snd_modal_vol");
        expect(m.title.length).toBeLessThanOrEqual(45);
        const campo = m.components.flatMap((c) => (c.component?.custom_id === "valor" ? [c] : []))[0];
        expect(campo.label.length).toBeLessThanOrEqual(45);
        expect(campo.label).toContain("25");
        expect(campo.label).toContain("200");
        expect(campo.component).toMatchObject({ required: true, max_length: 8 });
        expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();

        const fuera = interaccion("snd_op_vol_sel", { voz: "otro", canalBot: "voz", values: ["otro"] });
        await menu.manejar({}, fuera, deps);
        expect(fuera.showModal).not.toHaveBeenCalled();
        expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();
        expect(textos(fuera.update.mock.calls[0][0])[0]).toContain(control.AVISO_VOLUMEN);
    });

    test("el desplegable sin permiso no cambia nada y lo dice en el menú", async () => {
        const deps = depsBase();
        const i = interaccion("snd_op_vol_sel", { voz: "otro", canalBot: "voz", values: ["150"] });
        await menu.manejar({}, i, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(textos(i.update.mock.calls[0][0])[0]).toContain(control.AVISO_VOLUMEN);
    });

    test("el modal acepta 150 y 150 % y actualiza el menú con FLAG_V2", async () => {
        for (const valor of ["150", "150 %"]) {
            const deps = depsBase();
            const i = interaccion("snd_modal_vol", { admin: true, campos: { valor } });
            await enrutador.manejar({}, i, deps);
            expect(i.deferUpdate).toHaveBeenCalled();
            expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, 0.5);
            expect(deps.repintado.repintarCanal).toHaveBeenCalledWith({}, G, "c1");
            const payload = i.editReply.mock.calls[0][0];
            expect(payload.flags).toBe(FLAG_V2);
            expect(payload.attachments).toEqual([]);
            expect(textos(payload)[0]).toContain("150 %");
        }
    });

    test("el modal rechaza valores inválidos o fuera de rango sin cambiar nada y lo dice", async () => {
        for (const valor of ["", "abc", "150.5", "150%%", "24", "201", "-100"]) {
            const deps = depsBase();
            const i = interaccion("snd_modal_vol", { admin: true, campos: { valor } });
            await menu.enviarVolumen(i, deps);
            expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();
            expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
            const payload = i.editReply.mock.calls[0][0];
            expect(payload.flags).toBe(FLAG_V2);
            expect(textos(payload)[0]).toContain("entre 25 y 200");
        }
    });

    test("el modal acepta los topes 25 % y 200 %", async () => {
        for (const [valor, delta] of [
            ["25", -0.75],
            ["200", 1],
        ]) {
            const deps = depsBase();
            const i = interaccion("snd_modal_vol", { admin: true, campos: { valor } });
            await menu.enviarVolumen(i, deps);
            expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, delta);
            expect(textos(i.editReply.mock.calls[0][0])[0]).toContain(valor === "25" ? "25 %" : "200 %");
        }
    });

    test("al enviar el modal se vuelve a comprobar el permiso", async () => {
        const deps = depsBase();
        const i = interaccion("snd_modal_vol", { voz: "otro", canalBot: "voz", campos: { valor: "150" } });
        await menu.enviarVolumen(i, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).not.toHaveBeenCalled();
        expect(deps.repintado.repintarCanal).not.toHaveBeenCalled();
        expect(textos(i.editReply.mock.calls[0][0])[0]).toContain(control.AVISO_VOLUMEN);
    });

    test("el modal funciona con quien está en el canal de voz del bot", async () => {
        const deps = depsBase();
        const i = interaccion("snd_modal_vol", { voz: "voz", canalBot: "voz", campos: { valor: "125 %" } });
        await menu.enviarVolumen(i, deps);
        expect(deps.sonidos.cambiarVolumenGeneral).toHaveBeenCalledWith(G, 0.25);
        expect(textos(i.editReply.mock.calls[0][0])[0]).toContain("125 %");
    });
});
