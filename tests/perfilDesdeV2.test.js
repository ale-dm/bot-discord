// Las pantallas de /perfil en Components V2 (#1071): la navegación edita el mismo mensaje (también los mensajes
// antiguos en embed) y solo ◄ Perfil de la portada V2 del casino abre el perfil en un mensaje nuevo privado y marcado.
const { MessageFlags } = require("discord.js");
const dinero = require("../src/systems/dinero");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto } = require("./helpers/v2");

const G = "g-perfil-v2";
const guild = { id: G, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null };
let n = 0;
const nuevo = () => {
    const id = `pv2-${++n}`;
    dinero.asegurarCuenta(id);
    return id;
};

const mensajeCasino = (userId) => ({
    id: `msg-casino-${++n}`,
    flags: FLAG_V2,
    interaction: { user: { id: userId } },
    components: [
        {
            type: 1,
            components: [
                { type: 2, custom_id: "casino_stats" },
                { type: 2, custom_id: `perfil_ver_${userId}_${userId}` },
            ],
        },
    ],
});

function interaccion(customId, userId, extra = {}) {
    return {
        customId,
        guild,
        guildId: G,
        user: { id: userId, username: userId, tag: userId },
        client: { users: { fetch: async (id) => ({ id, username: id }) } },
        message: { id: `msg-pv2-${++n}`, flags: FLAG_V2, interaction: { user: { id: userId } } },
        reply: jest.fn(async () => ({ resource: { message: { id: `resp-pv2-${++n}` } } })),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        ...extra,
    };
}

test("pulsar ◄ Perfil sobre la portada V2 del casino abre el perfil en un mensaje nuevo privado V2", async () => {
    const u = nuevo();
    const idResp = `resp-perfil-${++n}`;
    const i = interaccion(`perfil_ver_${u}_${u}`, u, {
        message: mensajeCasino(u),
        reply: jest.fn(async () => ({ resource: { message: { id: idResp } } })),
    });
    delete i.deferReply;
    delete i.editReply;

    await perfilCmd.handleButton(null, i);

    expect(i.update).not.toHaveBeenCalled();
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.withResponse).toBe(true);
    expect(payload).not.toHaveProperty("embeds");
    expect(payload).not.toHaveProperty("content");
    expect(payload.allowedMentions).toEqual({ parse: [] });
    expect(texto(payload)).toContain("Racha");
    expect(JSON.stringify(payload)).toContain("attachment://perfil-tarjeta-animada-");
    expect(perfilPrivado.esDePerfilPrivado(idResp)).toBe(true);
});

test("pulsar ◄ Perfil dos veces seguidas no edita la portada del casino y sus botones funcionan en el perfil nuevo", async () => {
    const u = nuevo();
    for (let vez = 0; vez < 2; vez++) {
        const idResp = `resp-doble-${++n}`;
        const i = interaccion(`perfil_ver_${u}_${u}`, u, {
            message: mensajeCasino(u),
            reply: jest.fn(async () => ({ resource: { message: { id: idResp } } })),
        });
        delete i.deferUpdate;
        delete i.editReply;
        await perfilCmd.handleButton(null, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledTimes(1);
        expect(perfilPrivado.esDePerfilPrivado(idResp)).toBe(true);
    }

    const idPerfil = `perfil-abierto-${++n}`;
    const tab = interaccion(`perfil_logros_${u}_${u}_0_0_tab`, u, {
        message: { id: idPerfil, flags: FLAG_V2, interaction: { user: { id: u } } },
    });
    await perfilCmd.handleButton(null, tab);
    expect(tab.reply).not.toHaveBeenCalled();
    expect(tab.deferUpdate).toHaveBeenCalledTimes(1);
    expect(texto(tab.editReply.mock.calls[0][0])).toContain("Completados");
});

test("otra persona no puede usar el botón ◄ Perfil de una portada ajena", async () => {
    const u = nuevo();
    const otro = nuevo();
    const i = interaccion(`perfil_ver_${u}_${u}`, otro, { message: mensajeCasino(u) });
    delete i.deferUpdate;
    delete i.editReply;

    await perfilCmd.handleButton(null, i);

    expect(i.update).not.toHaveBeenCalled();
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.content).toMatch(/Solo quien abrió el panel/);
    expect(payload.allowedMentions).toEqual({ parse: [] });
    expect(payload.embeds).toBeUndefined();
});

test("los botones de perfil sobre una pantalla V2 propia editan el mismo mensaje y la dejan en V2", async () => {
    const u = nuevo();
    const ids = [
        `perfil_eco_${u}_${u}`,
        `perfil_logros_${u}_${u}_0_0_tab`,
        `perfil_rank_${u}_${u}_nivel_0_tab`,
        `perfil_vitrinapag_${u}_${u}_0`,
        `perfil_vitrinavaciar_${u}_${u}`,
        `perfil_reclamartodo_${u}_${u}_todos`,
        `nivel_profile_${u}_${u}`,
    ];
    for (const customId of ids) {
        const i = interaccion(customId, u);
        await perfilCmd.handleButton(null, i);
        expect({ id: customId, reply: i.reply.mock.calls.length }).toEqual({ id: customId, reply: 0 });
        expect({ id: customId, deferUpdate: i.deferUpdate.mock.calls.length }).toEqual({ id: customId, deferUpdate: 1 });
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(payload.allowedMentions).toEqual({ parse: [] });
    }
});

test("los botones de perfil de mensajes antiguos en embed se convierten al editarlos en V2", async () => {
    const u = nuevo();
    const i = interaccion(`perfil_eco_${u}_${u}`, u, {
        message: { id: `viejo-${++n}`, interaction: { user: { id: u } }, embeds: [{ data: { title: "Viejo" } }] },
    });
    delete i.deferUpdate;
    delete i.editReply;
    await perfilCmd.handleButton(null, i);
    expect(i.reply).not.toHaveBeenCalled();
    const payload = i.update.mock.calls[0][0];
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(payload.attachments).toEqual([]);
    expect(texto(payload)).toContain("Patrimonio neto");
});

test("el menú de rankings y la vitrina sobre una pantalla V2 editan el mismo mensaje", async () => {
    const u = nuevo();
    const rango = interaccion(`perfil_ranksel_${u}_${u}`, u, { values: ["nivel"] });
    await perfilCmd.handleSelect(null, rango);
    expect(rango.reply).not.toHaveBeenCalled();
    expect(rango.deferUpdate).toHaveBeenCalledTimes(1);
    const payloadRango = rango.editReply.mock.calls[0][0];
    expect(payloadRango.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payloadRango.attachments).toEqual([]);
    expect(texto(payloadRango)).toContain("Página 1");

    const vitrina = interaccion(`perfil_vitrinasel_${u}_${u}_0`, u, { values: [] });
    await perfilCmd.handleSelect(null, vitrina);
    expect(vitrina.reply).not.toHaveBeenCalled();
    expect(vitrina.deferUpdate).toHaveBeenCalledTimes(1);
    const payloadVitrina = vitrina.editReply.mock.calls[0][0];
    expect(payloadVitrina.flags & FLAG_V2).toBe(FLAG_V2);
    expect(texto(payloadVitrina)).toContain("Aún no has conseguido logros");
});
