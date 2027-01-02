// 🎭🎁 Panel admin (#1352): Recompensas y Ventajas por filas en Components V2. Permisos de admin, formularios que
// vuelven a su página editando el mismo mensaje (o en privado V2 si no vienen de él) y botones de fila.
const { MessageFlags } = require("discord.js");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const xp = require("../src/systems/xpSystem");
const ventajas = require("../src/systems/ventajas");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1352-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function interaccion({ guildId = nuevoServidor(), admin = true, ...extra } = {}) {
    const permisos = admin ? PERMISOS : { has: () => false };
    return {
        customId: "",
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(), fetch: async () => null },
        },
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: permisos,
        member: { permissions: permisos },
        client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
        message: { id: "msg-1352", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        values: [],
        fields: {
            getTextInputValue: (id) => extra.valores?.[id] ?? "",
            getSelectedRoles: (id) => (extra.valores?.[id] ? new Map([[extra.valores[id], {}]]) : null),
        },
        ...extra,
    };
}

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
}

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

test("sin permiso de admin no se abren las pantallas ni se ejecutan las acciones de fila", async () => {
    const g = nuevoServidor();
    xp.setReward(g, 8, "10000000000000008", "Rol");
    for (const id of [
        "paneladmin_levels_rewards",
        "paneladmin_levels_ventajas",
        "paneladmin_levels_reward_rowremove_8_10000000000000008",
        "paneladmin_levels_ventaja_edit_conectar",
    ]) {
        const i = interaccion({ customId: id, guildId: g, admin: false });
        await paneladmin.handleButton(i.client, i);
        expect(ultimo(i.reply).content).toBe("No tienes permisos.");
    }
    expect(xp.getRewards(g)).toHaveLength(1);
});

test("el formulario de descripción de una recompensa desde la página 3 edita el panel y vuelve a esa página", async () => {
    const g = nuevoServidor();
    for (let nivel = 1; nivel <= 12; nivel++) xp.setReward(g, nivel, `100000000000${String(nivel).padStart(5, "0")}`, `R${nivel}`);
    const i = interaccion({
        customId: "paneladmin_levels_reward_desc_modal",
        guildId: g,
        valores: { nivel: "11", role_id: "10000000000000011", emoji: "🎁", descripcion: "Nueva" },
    });
    await paneladmin.handleModal(i.client, i);
    expect(i.deferUpdate).toHaveBeenCalled();
    const payload = ultimo(i.editReply);
    comprobarV2(payload);
    expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
    const t = texto(payload);
    expect(t).toContain("LVL 11");
    expect(t).toContain("🎁 Nueva");
    expect(t).toContain("Página 3/3");
    expect(t).not.toContain("LVL 1 →");
});

test("el formulario de una ventaja abierto desde la página 2 edita el panel y vuelve a esa página", async () => {
    const g = nuevoServidor();
    const largos = Array.from({ length: 20 }, (_, i) => [i * 10 + 1, 123456789]);
    for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(g, clave, largos);
    const primera = interaccion({ customId: "paneladmin_levels_ventajas", guildId: g });
    await paneladmin.handleButton(primera.client, primera);
    const pagina2 = ultimo(primera.editReply);
    const clave = ids(pagina2)
        .find((id) => id.startsWith("paneladmin_levels_ventaja_edit_"))
        .slice("paneladmin_levels_ventaja_edit_".length);
    const nuevoTexto = largos.map(([nivel]) => `${nivel}:987654321`).join(", ");
    const i = interaccion({
        customId: `paneladmin_levels_ventaja_modal_${clave}`,
        guildId: g,
        valores: { escalones: nuevoTexto },
    });
    await paneladmin.handleModal(i.client, i);
    const payload = ultimo(i.editReply);
    comprobarV2(payload);
    expect(texto(payload)).toContain("987654321");
    expect(ids(payload)).toContain(`paneladmin_levels_ventaja_edit_${clave}`);
});
