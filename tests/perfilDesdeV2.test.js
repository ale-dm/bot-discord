// ◄ Perfil y el resto de botones y menús perfil_* sobre mensajes Components V2 (#1041): no se edita el mensaje V2
// con embeds; se abre el perfil en un mensaje nuevo privado y marcado para que lo que se abra desde él siga en privado.
const { MessageFlags } = require("discord.js");
const dinero = require("../src/systems/dinero");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");

const G = "g-perfil-v2";
const guild = { id: G, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null };
let n = 0;
const nuevo = () => {
    const id = `pv2-${++n}`;
    dinero.asegurarCuenta(id);
    return id;
};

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

test("pulsar ◄ Perfil sobre la portada V2 del casino abre el perfil en privado sin editar el mensaje", async () => {
    const u = nuevo();
    const idResp = `resp-perfil-${++n}`;
    const i = interaccion(`perfil_ver_${u}_${u}`, u);
    i.reply.mockResolvedValue({ resource: { message: { id: idResp } } });

    await perfilCmd.handleButton(null, i);

    expect(i.update).not.toHaveBeenCalled();
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.flags & FLAG_V2).toBe(0);
    expect(payload.withResponse).toBe(true);
    expect(payload.embeds.length).toBeGreaterThan(0);
    expect(perfilPrivado.esDePerfilPrivado(idResp)).toBe(true);
});

test("pulsar ◄ Perfil dos veces seguidas no edita el mensaje V2 y sus botones funcionan en el perfil nuevo", async () => {
    const u = nuevo();
    for (let vez = 0; vez < 2; vez++) {
        const idResp = `resp-doble-${++n}`;
        const i = interaccion(`perfil_ver_${u}_${u}`, u);
        i.reply.mockResolvedValue({ resource: { message: { id: idResp } } });
        await perfilCmd.handleButton(null, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledTimes(1);
        expect(perfilPrivado.esDePerfilPrivado(idResp)).toBe(true);
    }

    const idPerfil = `perfil-abierto-${++n}`;
    const tab = interaccion(`perfil_logros_${u}_${u}_0_0_tab`, u, {
        message: { id: idPerfil, interaction: { user: { id: u } } },
    });
    await perfilCmd.handleButton(null, tab);
    expect(tab.reply).not.toHaveBeenCalled();
    expect(tab.update).toHaveBeenCalledTimes(1);
    expect(tab.update.mock.calls[0][0].embeds[0].data.title).toMatch(/logros/i);
});

test("otra persona no puede usar el botón ◄ Perfil de una portada ajena", async () => {
    const u = nuevo();
    const otro = nuevo();
    const i = interaccion(`perfil_ver_${u}_${u}`, otro);

    await perfilCmd.handleButton(null, i);

    expect(i.update).not.toHaveBeenCalled();
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.content).toMatch(/Solo quien abrió el panel/);
    expect(payload.embeds).toBeUndefined();
});

test("el resto de botones de perfil sobre un mensaje V2 abren su pantalla en privado y marcada", async () => {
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
        const idResp = `resp-${++n}`;
        const i = interaccion(customId, u);
        i.reply.mockResolvedValue({ resource: { message: { id: idResp } } });

        await perfilCmd.handleButton(null, i);

        expect({ id: customId, update: i.update.mock.calls.length }).toEqual({ id: customId, update: 0 });
        expect({ id: customId, reply: i.reply.mock.calls.length }).toEqual({ id: customId, reply: 1 });
        const payload = i.reply.mock.calls[0][0];
        expect({ id: customId, efimero: payload.flags & MessageFlags.Ephemeral }).toEqual({
            id: customId,
            efimero: MessageFlags.Ephemeral,
        });
        expect(payload.withResponse).toBe(true);
        expect(perfilPrivado.esDePerfilPrivado(idResp)).toBe(true);
    }
});

test("los menús de perfil sobre un mensaje V2 también abren su pantalla en privado y marcada", async () => {
    const u = nuevo();
    const idRango = `resp-rango-${++n}`;
    const rango = interaccion(`perfil_ranksel_${u}_${u}`, u, { values: ["nivel"] });
    rango.reply.mockResolvedValue({ resource: { message: { id: idRango } } });
    await perfilCmd.handleSelect(null, rango);
    expect(rango.update).not.toHaveBeenCalled();
    const payloadRango = rango.reply.mock.calls[0][0];
    expect(payloadRango.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payloadRango.embeds.length).toBeGreaterThan(0);
    expect(perfilPrivado.esDePerfilPrivado(idRango)).toBe(true);

    const idVitrina = `resp-vitrina-${++n}`;
    const vitrina = interaccion(`perfil_vitrinasel_${u}_${u}_0`, u, { values: [] });
    vitrina.reply.mockResolvedValue({ resource: { message: { id: idVitrina } } });
    await perfilCmd.handleSelect(null, vitrina);
    expect(vitrina.update).not.toHaveBeenCalled();
    const payloadVitrina = vitrina.reply.mock.calls[0][0];
    expect(payloadVitrina.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payloadVitrina.embeds[0].data.description).toContain("Vitrina guardada");
    expect(perfilPrivado.esDePerfilPrivado(idVitrina)).toBe(true);
});
