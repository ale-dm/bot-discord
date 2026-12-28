// 🎨 El color de nombre desde /perfil (#800), sin Discord.
const db = require("../src/core/db");
const perfilCmd = require("../src/commands/progresion/perfil");
const colorPanel = require("../src/paneles/perfil/color");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { ponerColor, quitarColor } = require("../src/discord/envios/colores");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto: textoV2, selects: selectsV2, botones: botonesV2 } = require("./helpers/v2");

const G = "guild-color";

function rol(id, name, miembros = []) {
    return {
        id,
        name,
        members: { filter: (f) => new Map(miembros.filter((m) => f({ id: m })).map((m) => [m, m])) },
        delete: jest.fn(async () => {}),
        setPosition: jest.fn(async () => {}),
    };
}

function persona(roles = []) {
    const cache = new Map(roles.map((r) => [r.id, r]));
    const creados = [];
    const guild = {
        id: G,
        members: { me: { roles: { highest: { position: 30 } } } },
        roles: {
            cache: { find: (f) => [...cache.values()].find(f) },
            create: jest.fn(async (datos) => {
                const nuevo = rol(`n${creados.length}`, datos.name);
                creados.push({ datos, nuevo });
                return nuevo;
            }),
        },
    };
    const member = { id: "ana", guild, roles: { cache, add: jest.fn(async () => {}), remove: jest.fn(async () => {}) } };
    return { member, guild, creados };
}

test("crea el rol sin permisos, bajo el del bot, y quita el color anterior borrándolo si no lo usa nadie", async () => {
    const viejo = rol("v", "🎨 Azul", ["ana"]);
    const { member, creados } = persona([viejo]);
    await ponerColor(member, "Rojo");
    expect(creados[0].datos).toMatchObject({ name: "🎨 Rojo", permissions: [] });
    expect(creados[0].nuevo.setPosition).toHaveBeenCalledWith(29);
    expect(member.roles.remove).toHaveBeenCalledWith(viejo, "Color propio");
    expect(viejo.delete).toHaveBeenCalled();
});

test("un color que usa otra persona no se borra, y sin colores no se quita nada", async () => {
    const compartido = rol("c", "🎨 Verde", ["ana", "bea"]);
    const { member } = persona([compartido]);
    expect(await quitarColor(member)).toBe(true);
    expect(compartido.delete).not.toHaveBeenCalled();
    expect(await quitarColor(persona([rol("x", "Otro")]).member)).toBe(false);
});

const conNivel = (nivel) => db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, 'ana', ?)").run(G, nivel);
const interaccion = (customId, extra = {}) => {
    const { member, guild } = persona();
    return { customId, guild, guildId: G, member, user: { id: "ana" }, reply: jest.fn(async () => {}), ...extra };
};
const opciones = (i) => selectsV2(i.reply.mock.calls[0][0])[0].options.map((o) => o.value);

test("el botón abre el menú en privado; sin el nivel 50 solo deja quitar", async () => {
    conNivel(49);
    const sin = interaccion("perfil_color_ana_ana");
    await perfilCmd.handleButton({}, sin);
    expect(textoV2(sin.reply.mock.calls[0][0])).toMatch(/nivel 50/);
    expect(opciones(sin)).toEqual(["quitar"]);

    conNivel(50);
    const con = interaccion("perfil_color_ana_ana");
    await perfilCmd.handleButton({}, con);
    expect(opciones(con)).toHaveLength(13);
});

test("elegir un color sin el nivel no lo pone", async () => {
    conNivel(10);
    const i = interaccion("perfil_colorsel_ana_ana", { values: ["Rojo"], deferUpdate: jest.fn() });
    await perfilCmd.handleSelect({}, i);
    expect(i.deferUpdate).not.toHaveBeenCalled();
    expect(i.member.roles.add).not.toHaveBeenCalled();
});

test("elegir un color dibuja la vista previa y no lo pone hasta confirmar", async () => {
    conNivel(50);
    const { member, guild } = persona();
    let diferido = false;
    const spy = jest.spyOn(perfilDibujo, "renderizarCabecera").mockImplementation(async () => {
        expect(diferido).toBe(true);
        return Buffer.from("png-de-prueba");
    });
    const i = {
        customId: "perfil_colorsel_ana_ana",
        values: ["Rojo"],
        guild,
        guildId: G,
        member,
        user: { id: "ana" },
        deferUpdate: jest.fn(async () => {
            diferido = true;
        }),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
    await perfilCmd.handleSelect({}, i);
    expect(spy).toHaveBeenCalled();
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.reply).not.toHaveBeenCalled();
    expect(member.roles.add).not.toHaveBeenCalled();
    const previa = i.editReply.mock.calls[0][0];
    expect(previa.flags & FLAG_V2).toBe(FLAG_V2);
    expect(previa.content).toBeNull();
    expect(previa.embeds).toEqual([]);
    expect(previa.attachments).toEqual([]);
    expect(previa.files).toHaveLength(1);
    expect(previa.components[0].toJSON().components.some((c) => c.type === 12)).toBe(true);
    expect(botonesV2(previa).map((b) => b.custom_id)).toEqual(["perfil_colorok_ana_ana_Rojo", "perfil_colorcance_ana_ana"]);
    expect(textoV2(previa)).toContain("Rojo");

    const confirmar = {
        customId: "perfil_colorok_ana_ana_Rojo",
        guild,
        guildId: G,
        member,
        user: { id: "ana" },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton({}, confirmar);
    expect(confirmar.deferUpdate).toHaveBeenCalledTimes(1);
    expect(member.roles.add).toHaveBeenCalledTimes(1);
    expect(textoV2(confirmar.editReply.mock.calls[0][0])).toContain("Rojo");
    spy.mockRestore();
});

test("si falla el dibujo de la vista previa se puede confirmar igualmente sin imagen", async () => {
    conNivel(50);
    const { member, guild } = persona();
    const spy = jest.spyOn(perfilDibujo, "renderizarCabecera").mockRejectedValue(new Error("sin resvg"));
    const i = {
        customId: "perfil_colorsel_ana_ana",
        values: ["Azul"],
        guild,
        guildId: G,
        member,
        user: { id: "ana" },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
    await perfilCmd.handleSelect({}, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    const previa = i.editReply.mock.calls[0][0];
    expect(previa.files).toBeUndefined();
    expect(textoV2(previa)).toContain("No he podido dibujar la vista previa");
    expect(botonesV2(previa).map((b) => b.custom_id)).toContain("perfil_colorok_ana_ana_Azul");
    expect(member.roles.add).not.toHaveBeenCalled();
    spy.mockRestore();
});

test("cancelar la vista previa vuelve al menú de colores sin cambiar nada", async () => {
    conNivel(50);
    const { member, guild } = persona();
    const i = {
        customId: "perfil_colorcance_ana_ana",
        guild,
        guildId: G,
        member,
        user: { id: "ana" },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton({}, i);
    expect(member.roles.add).not.toHaveBeenCalled();
    expect(selectsV2(i.editReply.mock.calls[0][0])[0].custom_id).toBe("perfil_colorsel_ana_ana");
});

test("la vista previa dibuja el nombre con el color elegido sobre la base de perfilDibujo", async () => {
    const png = await colorPanel.dibujarPrevia({ nombre: "Ana", color: "Rojo" });
    expect(Buffer.isBuffer(png)).toBe(true);
    expect(png.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
});

test("la vista previa del color no repite el título cuando hay imagen y sí lo deja sin imagen", async () => {
    const png = await colorPanel.dibujarPrevia({ nombre: "Ana", color: "Rojo" });
    const conImagen = colorPanel.construirPrevia("ana", "ana", "Rojo", png);
    const sinImagen = colorPanel.construirPrevia("ana", "ana", "Rojo", null);
    expect(textoV2(conImagen)).not.toContain("## 🎨 Color de nombre");
    expect(textoV2(conImagen)).toContain("Así se verá tu nombre con");
    expect(conImagen.files).toHaveLength(1);
    expect(textoV2(sinImagen)).toContain("## 🎨 Color de nombre");
    expect(sinImagen.files).toBeUndefined();
});
