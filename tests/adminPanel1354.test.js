// 🤖🎯 Panel admin (#1354): Duende IA, tono, voz y probabilidad por canal en Components V2 por filas, con un botón
// por cosa, ▶️ Escuchar y probabilidad paginada con su acción por fila. Mismos ids, permisos, reglas, auditoría y
// `responderAlOrigen`; cabecera dibujada con respaldo sin imagen, y 40 componentes / 4.000 caracteres en el peor caso.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const probabilidadCanal = require("../src/systems/duende/probabilidadCanal");
const tts = require("../src/services/tts");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1354-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
const CANAL_A = "111111111111111111";
const CANAL_B = "222222222222222222";

function servidor(guildId, { canales = [] } = {}) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(canales.map((id) => [id, { id }])), fetch: async () => null },
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, guild, ...extra } = {}) {
    const permisos = admin ? PERMISOS : { has: () => false };
    return {
        customId: "",
        guildId,
        guild: guild || servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: permisos,
        member: { permissions: permisos },
        client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
        message: { id: "msg-1354", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: campos({}),
        values: [],
        ...extra,
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "",
        getStringSelectValues: (id) => [valores[id] ?? ""],
        getSelectedChannels: (id) => (valores[id] ? new Map([[valores[id], {}]]) : new Map()),
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(lista.length).toBeGreaterThan(0);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const f of filas(payload)) expect(f.components.length).toBeLessThanOrEqual(5);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

const boton = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const paginaSiguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;
const conCanales = (guildId, entradas) =>
    guildSettings.setSetting(guildId, "duende.canales_probabilidad", probabilidadCanal.serializar(entradas));

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("🤖 Duende IA por filas", () => {
    test("sale en V2 con cabecera dibujada, una fila por apartado con su botón y todos los ids de siempre", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "duende.model": "gemini-del-panel",
            "duende.allowed_channel_id": CANAL_A,
            "duende.espontaneo_enabled": 1,
            "duende.espontaneo_channel_id": CANAL_B,
            "duende.madrugada_activa": 1,
            "duende.madrugada_desde": 1,
            "duende.madrugada_hasta": 8,
            "duende.canales_formales": `${CANAL_A},${CANAL_B}`,
        });
        conCanales(g, [{ canalId: CANAL_A, porcentaje: 50 }]);
        const payload = await pulsar("paneladmin_cfg_duende", { guildId: g });
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toMatch(/^paneladmin-config-[0-9a-f]+\.png$/);
        const t = texto(payload);
        expect(t).toContain("Modelo: gemini-del-panel");
        expect(t).toContain("Temperatura: 0.7");
        expect(t).toContain("Historial: 20");
        expect(t).toContain(`Canal permitido`);
        expect(t).toContain(`<#${CANAL_A}>`);
        expect(t).toContain(`Activos en <#${CANAL_B}>`);
        expect(t).toContain("🌙 Más borde de 01:00 a 08:00");
        expect(t).toContain(`👔 Más formal en <#${CANAL_A}>, <#${CANAL_B}>`);
        expect(t).toContain("1 canal ajustado");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_duende_edit",
                "paneladmin_cfg_duende_channel",
                "paneladmin_cfg_duende_espontaneo",
                "paneladmin_cfg_duende_tono",
                "paneladmin_cfg_duende_voz",
                "paneladmin_cfg_duende_voz_muestra",
                "paneladmin_cfg_duende_dicc",
                "paneladmin_cfg_duende_prob",
                "paneladmin_apodos_home",
                "paneladmin_perfiles_home",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(boton(payload, "paneladmin_cfg_duende_voz_muestra").label).toBe("▶️ Escuchar");
        expect(boton(payload, "paneladmin_cfg_duende_prob").label).toBe("Abrir ▸");
    });

    test("con OpenCode activo enseña su modelo y el de Gemini de respaldo; con Gemini, el del servidor", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "duende.model", "gemini-del-panel");
        const antes = { chat: process.env.OPENCODE_CHAT, clave: process.env.OPENCODE_API_KEY, modelo: process.env.OPENCODE_CHAT_MODEL };
        try {
            process.env.OPENCODE_CHAT = "1";
            process.env.OPENCODE_API_KEY = "clave-oc";
            process.env.OPENCODE_CHAT_MODEL = "modelo-de-opencode";
            const conOpencode = await pulsar("paneladmin_cfg_duende", { guildId: g });
            expect(texto(conOpencode)).toContain("OpenCode: modelo-de-opencode");
            expect(texto(conOpencode)).toContain("Gemini de respaldo: gemini-del-panel");
        } finally {
            for (const [k, v] of [
                ["OPENCODE_CHAT", antes.chat],
                ["OPENCODE_API_KEY", antes.clave],
                ["OPENCODE_CHAT_MODEL", antes.modelo],
            ])
                if (v === undefined) delete process.env[k];
                else process.env[k] = v;
        }
        const conGemini = await pulsar("paneladmin_cfg_duende", { guildId: g });
        expect(texto(conGemini)).toContain("Modelo: gemini-del-panel");
        expect(texto(conGemini)).not.toContain("OpenCode:");
    });

    test("sin voz configurada enseña la voz por defecto; con ajustes guardados, los describe", async () => {
        const g = nuevoServidor();
        const sinAjustes = await pulsar("paneladmin_cfg_duende", { guildId: g });
        expect(texto(sinAjustes)).toContain("### 🔊 Voz");
        expect(texto(sinAjustes)).toContain("Álvaro");
        guildSettings.setManySettings(g, {
            "duende.voz": "es-ES-XimenaNeural",
            "duende.voz_velocidad": 30,
            "duende.voz_tono": 10,
            "duende.voz_volumen": -20,
        });
        const conAjustes = await pulsar("paneladmin_cfg_duende", { guildId: g });
        expect(texto(conAjustes)).toContain("Ximena · velocidad +30% · tono +10% · volumen -20%");
    });

    test("si falla el dibujo sale sin imagen con el título y las filas; sin permiso de admin no abre", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const payload = await pulsar("paneladmin_cfg_duende");
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("## 🤖 Duende IA");
        expect(ids(payload)).toContain("paneladmin_cfg_duende_edit");
        expect(ids(payload)).toContain("paneladmin_cfg_duende_prob");

        const sinAdmin = interaccion({ customId: "paneladmin_cfg_duende", admin: false });
        await paneladmin.handleButton(sinAdmin.client, sinAdmin);
        expect(ultimo(sinAdmin.reply).content).toBe("No tienes permisos.");
        expect(sinAdmin.deferUpdate).not.toHaveBeenCalled();
        expect(sinAdmin.editReply).not.toHaveBeenCalled();
    });

    test("con textos largos, muchos canales formales y nombre de servidor largo cabe en 40 componentes y 4.000 caracteres", async () => {
        const g = nuevoServidor();
        const formales = Array.from({ length: 80 }, (_, i) => String(700000000000000000n + BigInt(i))).join(",");
        guildSettings.setManySettings(g, {
            "duende.model": "m".repeat(3900),
            "duende.canales_formales": formales,
            "duende.allowed_channel_id": "c".repeat(3900),
            "duende.espontaneo_channel_id": "e".repeat(3900),
        });
        const guild = servidor(g);
        guild.name = "Servidor con un nombre larguísimo ".repeat(10);
        const payload = await pulsar("paneladmin_cfg_duende", { guildId: g, guild });
        expect(texto(payload)).toContain("más");
        expect(texto(payload)).not.toContain("m".repeat(500));
    });

    test("pulsar dos veces seguidas deja dos pantallas V2 válidas", async () => {
        const g = nuevoServidor();
        const primera = await pulsar("paneladmin_cfg_duende", { guildId: g });
        const segunda = await pulsar("paneladmin_cfg_duende", { guildId: g });
        comprobarV2(primera);
        comprobarV2(segunda);
    });
});

describe("🕐 Tono y 🔊 Voz con responderAlOrigen", () => {
    test("guardar la voz desde un mensaje edita el panel en V2; desde fuera responde en privado como antes", async () => {
        const g = nuevoServidor();
        const valores = { voz: "es-ES-XimenaNeural", velocidad: "30", tono: "10", volumen: "-20" };
        const i = interaccion({ customId: "paneladmin_cfg_duende_voz_modal", guildId: g, fields: campos(valores) });
        await paneladmin.handleModal(i.client, i);
        expect(i.deferUpdate).toHaveBeenCalledWith();
        const p = ultimo(i.editReply);
        comprobarV2(p);
        expect(texto(p)).toContain("Ximena · velocidad +30% · tono +10% · volumen -20%");
        expect(auditoria(g, "settings.duende.voz")).toBe(1);

        const fuera = interaccion({
            customId: "paneladmin_cfg_duende_voz_modal",
            guildId: g,
            isFromMessage: () => false,
            fields: campos(valores),
        });
        await paneladmin.handleModal(fuera.client, fuera);
        expect(fuera.reply).toHaveBeenCalledWith({ content: "✅ Voz del Duende actualizada.", flags: EPHEMERAL });
        expect(fuera.editReply).not.toHaveBeenCalled();
        expect(fuera.update).not.toHaveBeenCalled();
    });

    test("guardar el tono desde un mensaje edita el panel en V2 y conserva el aviso privado si no viene de él", async () => {
        const g = nuevoServidor();
        const valores = { activa: "1", desde: "1", hasta: "8", formales: CANAL_A };
        const i = interaccion({ customId: "paneladmin_cfg_duende_tono_modal", guildId: g, fields: campos(valores) });
        await paneladmin.handleModal(i.client, i);
        const p = ultimo(i.editReply);
        comprobarV2(p);
        expect(texto(p)).toContain("🌙 Más borde de 01:00 a 08:00");
        expect(texto(p)).toContain(`👔 Más formal en <#${CANAL_A}>`);
        expect(auditoria(g, "settings.duende.tono")).toBe(1);

        const fuera = interaccion({
            customId: "paneladmin_cfg_duende_tono_modal",
            guildId: g,
            isFromMessage: () => false,
            fields: campos(valores),
        });
        await paneladmin.handleModal(fuera.client, fuera);
        expect(fuera.reply).toHaveBeenCalledWith({ content: "✅ Tono del Duende actualizado.", flags: EPHEMERAL });
        expect(fuera.editReply).not.toHaveBeenCalled();
    });

    test("▶️ Escuchar falla sin romper: avisa en privado con lo que pasó", async () => {
        jest.spyOn(tts, "synthesizeSpeech").mockRejectedValue(new Error("Edge caído"));
        const i = interaccion({ customId: "paneladmin_cfg_duende_voz_muestra" });
        await paneladmin.handleButton(i.client, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(ultimo(i.editReply).content).toMatch(/❌ No se pudo generar la voz .*Edge caído/s);
    });
});

describe("🎯 Probabilidad por canal por filas", () => {
    test("sin canales ajustados avisa en una pantalla V2 con los botones de siempre y vuelta", async () => {
        const g = nuevoServidor();
        const payload = await pulsar("paneladmin_cfg_duende_prob", { guildId: g });
        expect(payload.files).toHaveLength(1);
        expect(texto(payload)).toContain("Canales ajustados (0)");
        expect(texto(payload)).toContain("Ninguno: todos los canales usan la probabilidad global.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_duende_prob_set",
                "paneladmin_cfg_duende_prob_remove",
                "paneladmin_cfg_duende",
                "paneladmin_cfg_home",
            ]),
        );
        expect(ids(payload).some((id) => id.startsWith("paneladmin_cfg_duende_prob_row_"))).toBe(false);
    });

    test("cada canal en su fila con 0 % y canal borrado; ➖ Quitar lo quita, audita y pulsar dos veces avisa sin auditar de más", async () => {
        const g = nuevoServidor();
        conCanales(g, [
            { canalId: CANAL_A, porcentaje: 0 },
            { canalId: CANAL_B, porcentaje: 75 },
        ]);
        const guild = servidor(g, { canales: [CANAL_B] }); // CANAL_A ya no existe en el servidor
        const payload = await pulsar("paneladmin_cfg_duende_prob", { guildId: g, guild });
        const t = texto(payload);
        expect(t).toContain(`<#${CANAL_A}>`);
        expect(t).toContain("**0 %** (solo si le hablan)");
        expect(t).toContain(`<#${CANAL_B}>`);
        expect(t).toContain("**75 %**");
        expect(t.match(/El canal ya no existe en el servidor/g)).toHaveLength(1);

        const quitar = await pulsar(`paneladmin_cfg_duende_prob_row_${CANAL_A}`, { guildId: g, guild });
        comprobarV2(quitar);
        expect(texto(quitar)).toContain(`<#${CANAL_A}> vuelve a usar la probabilidad global.`);
        expect(texto(quitar)).not.toContain(`### 🎯 <#${CANAL_A}>`);
        expect(probabilidadCanal.listar(g)).toEqual([{ canalId: CANAL_B, porcentaje: 75 }]);
        expect(auditoria(g, "settings.duende.canal_prob")).toBe(1);

        const otraVez = await pulsar(`paneladmin_cfg_duende_prob_row_${CANAL_A}`, { guildId: g, guild });
        comprobarV2(otraVez);
        expect(texto(otraVez)).toContain(`<#${CANAL_A}> no tiene ajuste`);
        expect(auditoria(g, "settings.duende.canal_prob")).toBe(1);
    });

    test("con 20 canales se paginan de 6 en 6 sin perder ninguno y cada página cumple los límites", async () => {
        const g = nuevoServidor();
        const entradas = Array.from({ length: 20 }, (_, i) => ({
            canalId: String(500000000000000000n + BigInt(i)),
            porcentaje: i === 5 ? 0 : (i % 100) + 1,
        }));
        conCanales(g, entradas);
        const vista = [];
        let siguiente = "paneladmin_cfg_duende_prob";
        for (let i = 0; i < 10 && siguiente; i++) {
            const payload = await pulsar(siguiente, { guildId: g });
            vista.push(payload);
            siguiente = paginaSiguiente(payload);
        }
        expect(vista.length).toBe(4);
        const todo = vista.map(texto).join("\n");
        expect(todo).toContain(`<#${entradas[0].canalId}>`);
        expect(todo).toContain(`<#${entradas.at(-1).canalId}>`);
        expect(todo).toContain("**0 %** (solo si le hablan)");
        expect(todo).toContain("Página 1/4");
        expect(todo).toContain("Página 4/4");
        for (const p of vista) comprobarV2(p);

        const fuera = await pulsar("paneladmin_cfg_duende_prob_p_99", { guildId: g });
        expect(texto(fuera)).toContain("Página 4/4");
        expect(texto(fuera)).toContain(`<#${entradas.at(-1).canalId}>`);
    });

    test("un formulario guardado desde una página que no es la primera vuelve a la página de su canal", async () => {
        const g = nuevoServidor();
        const entradas = Array.from({ length: 20 }, (_, i) => ({
            canalId: String(600000000000000000n + BigInt(i)),
            porcentaje: 50,
        }));
        conCanales(g, entradas);
        const canalPagina2 = entradas[8].canalId; // página índice 1 (segunda)
        const p = await formulario("paneladmin_cfg_duende_prob_set_modal", { canal: canalPagina2, porcentaje: "42" }, { guildId: g });
        comprobarV2(p);
        expect(texto(p)).toContain("Página 2/4");
        expect(texto(p)).toContain(`<#${canalPagina2}>`);
        expect(texto(p)).toContain("**42 %**");
        expect(probabilidadCanal.porcentajeDeCanal(g, canalPagina2)).toBe(42);

        const canalPagina3 = entradas[14].canalId;
        const q = await formulario("paneladmin_cfg_duende_prob_remove_modal", { canal: canalPagina3 }, { guildId: g });
        comprobarV2(q);
        expect(texto(q)).toContain("Página 3/4");
        expect(probabilidadCanal.porcentajeDeCanal(g, canalPagina3)).toBeNull();
        expect(auditoria(g, "settings.duende.canal_prob")).toBe(2);
    });

    test("un formulario que no viene de un mensaje responde en privado con su aviso, y un canal sin ajuste avisa sin auditar", async () => {
        const g = nuevoServidor();
        const fuera = await formulario(
            "paneladmin_cfg_duende_prob_set_modal",
            { canal: CANAL_A, porcentaje: "40" },
            { guildId: g, isFromMessage: () => false },
        );
        expect(fuera.flags & EPHEMERAL).toBe(EPHEMERAL);
        expect(fuera.content).toMatch(/contestará sin que le hablen con un \*\*40 %\*\*/);
        expect(probabilidadCanal.porcentajeDeCanal(g, CANAL_A)).toBe(40);

        const sinAjuste = await formulario("paneladmin_cfg_duende_prob_remove_modal", { canal: CANAL_B }, { guildId: g });
        expect(sinAjuste.content).toMatch(/no tiene ajuste/);
        expect(auditoria(g, "settings.duende.canal_prob")).toBe(1);
    });

    test("sin permiso de admin no se abre la pantalla ni se ejecuta la acción de fila ni el formulario", async () => {
        const g = nuevoServidor();
        conCanales(g, [{ canalId: CANAL_A, porcentaje: 50 }]);
        for (const id of ["paneladmin_cfg_duende_prob", `paneladmin_cfg_duende_prob_row_${CANAL_A}`]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: "paneladmin_cfg_duende_prob_set_modal",
            guildId: g,
            admin: false,
            fields: campos({ canal: CANAL_B, porcentaje: "30" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(probabilidadCanal.porcentajeDeCanal(g, CANAL_B)).toBeNull();
        expect(probabilidadCanal.porcentajeDeCanal(g, CANAL_A)).toBe(50);
    });
});
