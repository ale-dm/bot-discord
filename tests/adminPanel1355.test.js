// 🏷️🧠🗣️ Panel admin (#1355): Apodos, Perfiles del Duende y Pronunciación en Components V2 por filas, con acción
// por persona o entrada, paginación, ficha de perfil por secciones, borrados con confirmación y vuelta, sin recortes
// silenciosos y con los límites reales de V2 (40 componentes y 4.000 caracteres contando etiquetas).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const apodos = require("../src/systems/apodos");
const perfiles = require("../src/systems/duende/perfiles");
const vozDiccionario = require("../src/systems/vozDiccionario");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { ajustarTexto } = require("../src/paneles/perfilDibujo/texto");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1355-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

function servidor(guildId, { nombre = "Bosque Encantado" } = {}) {
    return {
        id: guildId,
        name: nombre,
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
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
        message: { id: "msg-1355", flags: FLAG_V2, attachments: [], components: [] },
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
        getSelectedUsers: (id) => (valores[id] ? new Map([[valores[id], {}]]) : new Map()),
        getSelectedRoles: () => new Map(),
        getSelectedChannels: () => new Map(),
        getStringSelectValues: (id) => [valores[id] ?? ""],
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    if (payload.attachments !== undefined) expect(payload.attachments).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

async function abrirModal(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    return ultimo(i.showModal);
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

async function seleccionar(customId, valores, extra = {}) {
    const i = interaccion({ customId, values: valores, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

async function elegirUsuario(customId, usuario, extra = {}) {
    const i = interaccion({
        customId,
        users: { first: () => usuario },
        ...extra,
    });
    await paneladmin.handleUserSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

const boton = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

async function recorrer(primerId, extra = {}) {
    const vistas = [];
    let id = primerId;
    for (let p = 0; p < 80 && id; p++) {
        const payload = await pulsar(id, extra);
        vistas.push(payload);
        id = siguientePagina(payload);
    }
    return vistas;
}

const textoDe = (vistas) => vistas.map(texto).join("\n");
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;
const ultimaAuditoria = (guildId, action) =>
    db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1").get(guildId, action);

beforeEach(() => {
    limpiarCachesImagen();
    db.exec("DELETE FROM duende_perfiles");
    db.exec("DELETE FROM duende_apodos");
    db.exec("DELETE FROM voz_diccionario");
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("🏷️ Apodos por filas", () => {
    test("sin apodos sale en V2 con su cabecera, aviso y botones de siempre", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_apodos_home", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("No hay apodos todavía.");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_apodos_add",
                "paneladmin_apodos_remove",
                "paneladmin_apodos_home",
                "paneladmin_cfg_duende",
            ]),
        );
        expect(ids(p).some((id) => id.startsWith("paneladmin_apodos_row_"))).toBe(false);
    });

    test("cada persona en su fila con su acción; añadir desde la fila abre el formulario y vuelve con aviso", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "111111111111111111", "Raúl", true);
        apodos.anadir(g, "111111111111111111", "el marcos");
        apodos.anadir(g, "222222222222222222", "perro");
        const p = await pulsar("paneladmin_apodos_home", { guildId: g });
        const t = texto(p);
        expect(t).toContain("<@111111111111111111>");
        expect(t).toContain("**Raúl**");
        expect(t).toContain("el marcos");
        expect(t).toContain("<@222222222222222222>");
        expect(t).toContain("**(sin nombre)**");
        expect(ids(p)).toContain("paneladmin_apodos_row_111111111111111111");

        const modal = await abrirModal("paneladmin_apodos_row_111111111111111111", { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_apodos_add_modal_111111111111111111");
        const guardado = await formulario(
            "paneladmin_apodos_add_modal_111111111111111111",
            { apodo: "nuevo", principal: "sí" },
            { guildId: g },
        );
        expect(texto(guardado)).toContain('"nuevo" → <@111111111111111111> (su nombre).');
        expect(ids(guardado)).toContain("paneladmin_apodos_home");
        expect(apodos.nombreDe(g, "111111111111111111")).toBe("nuevo");
        expect(auditoria(g, "duende.apodo.add")).toBe(1);
        expect(JSON.parse(ultimaAuditoria(g, "duende.apodo.add").details)).toMatchObject({
            apodo: "nuevo",
            discordId: "111111111111111111",
            principal: true,
        });

        const vuelta = await pulsar("paneladmin_apodos_home", { guildId: g });
        expect(texto(vuelta)).toContain("nuevo");
    });

    test("quitar pide confirmación, al confirmar borra con auditoría y vuelta; cancelar o repetir no audita de más", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "444444444444444444", "coneyo");
        const peticion = await formulario("paneladmin_apodos_remove_modal", { apodo: "  Coneyo " }, { guildId: g });
        expect(apodos.resolver(g, "coneyo")).toBe("444444444444444444");
        expect(texto(peticion)).toContain("¿Quitar **Coneyo** de <@444444444444444444>?");
        expect(auditoria(g, "duende.apodo.remove")).toBe(0);
        const cancelarId = ids(peticion).find((id) => id.startsWith("paneladmin_apodos_rmno_"));
        const cancelado = await pulsar(cancelarId, { guildId: g });
        expect(texto(cancelado)).toContain("No se ha quitado ningún apodo");
        expect(apodos.resolver(g, "coneyo")).toBe("444444444444444444");
        expect(auditoria(g, "duende.apodo.remove")).toBe(0);

        const otra = await formulario("paneladmin_apodos_remove_modal", { apodo: "coneyo" }, { guildId: g });
        const confirmarId = ids(otra).find((id) => id.startsWith("paneladmin_apodos_rmsi_"));
        const confirmado = await pulsar(confirmarId, { guildId: g });
        expect(apodos.resolver(g, "coneyo")).toBeNull();
        expect(texto(confirmado)).toContain('Quitado "coneyo" de <@444444444444444444>.');
        expect(ids(confirmado)).toContain("paneladmin_apodos_home");
        expect(auditoria(g, "duende.apodo.remove")).toBe(1);
        expect(JSON.parse(ultimaAuditoria(g, "duende.apodo.remove").details)).toEqual({
            apodo: "coneyo",
            discordId: "444444444444444444",
        });

        const repetido = await pulsar(confirmarId, { guildId: g });
        expect(texto(repetido)).toContain("ya no está pendiente");
        expect(auditoria(g, "duende.apodo.remove")).toBe(1);

        const fantasma = await formulario("paneladmin_apodos_remove_modal", { apodo: "fantasma" }, { guildId: g });
        expect(texto(fantasma)).toContain('No hay ningún apodo "fantasma".');
        expect(ids(fantasma)).toContain("paneladmin_apodos_home");
        expect(auditoria(g, "duende.apodo.remove")).toBe(1);
    });

    test("nombres y textos muy largos: la fila avisa del recorte y Ver muestra todo paginado sin perder nada", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "123123123123123123", "Principal", true);
        for (let k = 0; k < 55; k++) apodos.anadir(g, "123123123123123123", `apodo ${String(k).padStart(2, "0")} ${"x".repeat(45)}`);
        const lista = await pulsar("paneladmin_apodos_home", {
            guildId: g,
            guild: servidor(g, { nombre: "Nombre de servidor ".repeat(12) }),
        });
        expect(texto(lista)).toContain("Apodos recortados en la lista");
        expect(texto(lista)).not.toContain("apodo 54");
        expect(ids(lista)).toContain("paneladmin_apodos_ver_123123123123123123");
        expect(ids(lista)).not.toContain("paneladmin_apodos_row_123123123123123123");

        const vistas = await recorrer("paneladmin_apodos_ver_123123123123123123", { guildId: g });
        const todo = textoDe(vistas);
        expect(todo).toContain("apodo 00");
        expect(todo).toContain("apodo 54");
        expect(todo).toContain("Principal");
        for (const vista of vistas) comprobarV2(vista);
    });

    test("más de 25 personas se paginan de 6 en 6 sin perder ninguna y cada página cumple los límites", async () => {
        const g = nuevoServidor();
        const idsPersonas = Array.from({ length: 30 }, (_, k) => String(100000000000000000n + BigInt(k)));
        for (const [k, persona] of idsPersonas.entries()) {
            apodos.anadir(g, persona, `Persona ${String(k).padStart(2, "0")}`);
            apodos.anadir(g, persona, `apodo largo de la persona ${k} ${"a".repeat(40)}`);
        }
        const vistas = await recorrer("paneladmin_apodos_home", { guildId: g });
        expect(vistas.length).toBe(5);
        const todo = textoDe(vistas);
        for (const persona of idsPersonas) expect(todo).toContain(`<@${persona}>`);
        expect(todo).toContain("Página 1/5");
        expect(todo).toContain("Página 5/5");
        for (const vista of vistas) comprobarV2(vista);
        const fuera = await pulsar("paneladmin_apodos_home_p_99", { guildId: g });
        expect(texto(fuera)).toContain("Página 5/5");
        expect(texto(fuera)).toContain(`<@${idsPersonas.at(-1)}>`);
    });

    test("sin permiso de admin no abre, no añade ni quita; si falla el dibujo sale sin imagen; pulsar dos veces vale", async () => {
        const g = nuevoServidor();
        apodos.anadir(g, "555555555555555555", "guardado");
        for (const id of ["paneladmin_apodos_home", "paneladmin_apodos_row_555555555555555555", "paneladmin_apodos_add"]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: "paneladmin_apodos_remove_modal",
            guildId: g,
            admin: false,
            fields: campos({ apodo: "guardado" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(apodos.resolver(g, "guardado")).toBe("555555555555555555");

        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const sinImagen = await pulsar("paneladmin_apodos_home", { guildId: g });
        expect(sinImagen.files).toBeUndefined();
        expect(texto(sinImagen)).toContain("## 🏷️ Apodos del Duende");
        expect(ids(sinImagen)).toContain("paneladmin_apodos_row_555555555555555555");

        const a = await pulsar("paneladmin_apodos_home", { guildId: g });
        const b = await pulsar("paneladmin_apodos_home", { guildId: g });
        comprobarV2(a);
        comprobarV2(b);
    });
});

describe("🧠 Perfiles del Duende por filas", () => {
    test("sin perfiles avisa en V2 con sus botones y sin paginación", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_perfiles_home", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("No hay perfiles todavía.");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_perfiles_elegir", "paneladmin_perfiles_home", "paneladmin_cfg_duende"]));
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });

    test("perfil sin descripción, notas ni vincular se ve en su fila; Ver abre su ficha y audita la consulta", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "ana" }, "Ana");
        db.prepare("INSERT INTO duende_perfiles (username, nombre, descripcion, notas) VALUES ('viejo', 'Viejo', NULL, '[]')").run();
        const lista = await pulsar("paneladmin_perfiles_home", { guildId: g });
        const t = texto(lista);
        expect(t).toContain("<@123456789012345678>");
        expect(t).toContain("### 🧠 Ana");
        expect(t).toContain("sin descripción");
        expect(t).toContain("0 notas");
        expect(t).toContain("`viejo` *(sin vincular)*");
        expect(ids(lista)).toContain(`paneladmin_perfiles_ver_${perfil.id}`);

        const ficha = await pulsar(`paneladmin_perfiles_ver_${perfil.id}`, { guildId: g });
        const tf = texto(ficha);
        expect(tf).toContain("### 👤 Nombre\nAna");
        expect(tf).toContain("*(sin descripción)*");
        expect(tf).toContain("### 🗒️ Notas (0)\n*(sin notas)*");
        expect(tf).toContain("### 🏷️ Apodos");
        expect(tf).not.toContain("Sin vincular");
        expect(auditoria(g, "consulta.perfil")).toBe(1);
        expect(JSON.parse(ultimaAuditoria(g, "consulta.perfil").details)).toEqual({
            perfilId: perfil.id,
            discordId: "123456789012345678",
        });
        expect(ids(ficha)).toEqual(
            expect.arrayContaining([
                `paneladmin_perfiles_editar_${perfil.id}`,
                `paneladmin_perfiles_notas_${perfil.id}`,
                `paneladmin_perfiles_borrar_${perfil.id}`,
                "paneladmin_perfiles_elegir_otro",
            ]),
        );
        expect(boton(ficha, `paneladmin_perfiles_notas_${perfil.id}`).disabled).toBe(true);

        const idViejo = db.prepare("SELECT id FROM duende_perfiles WHERE username = 'viejo'").get().id;
        expect(ids(lista)).toContain(`paneladmin_perfiles_ver_${idViejo}`);
        const sinVincular = await pulsar(`paneladmin_perfiles_ver_${idViejo}`, { guildId: g });
        expect(texto(sinVincular)).toContain("Sin vincular");
        expect(texto(sinVincular)).toContain("### 👤 Nombre\nViejo");
        expect(auditoria(g, "consulta.perfil")).toBe(2);
    });

    test("ficha llena se pagina sin recortes y avisa del corte del perfil; un nombre largo se ve entero en la ficha", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "rau" }, "Raúl");
        const descripcion = ("INICIO " + "palabra ".repeat(600)).slice(0, 3996) + " FIN";
        const notas = Array.from({ length: perfiles.MAX_NOTAS }, (_, i) => `N${String(i + 1).padStart(2, "0")} ` + "n".repeat(196));
        expect(
            perfiles.actualizarPerfil(perfil.id, { nombre: "Raúl", username: "rau", discordId: "123456789012345678", descripcion, notas })
                .ok,
        ).toBe(true);
        const vistas = await recorrer(`paneladmin_perfiles_ver_${perfil.id}`, { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        expect(todo).toContain("INICIO");
        expect(todo).toContain("FIN");
        expect(todo).toContain("N15");
        expect(todo).not.toContain("\n…");
        expect(texto(vistas[0])).toMatch(/se corta/);
        for (const vista of vistas) comprobarV2(vista);
        const ultima = await pulsar(`paneladmin_perfiles_pagina_${perfil.id}_99`, { guildId: g });
        expect(texto(ultima)).toContain("N15");

        const profeLargo = perfiles.asegurarPerfil({ id: "223456789012345678", username: "largo" }, "Normal");
        const nombreLargo = "Nombre enormemente largo ".repeat(20);
        db.prepare("UPDATE duende_perfiles SET nombre = ? WHERE id = ?").run(nombreLargo, profeLargo.id);
        const lista = await pulsar("paneladmin_perfiles_home", { guildId: g });
        expect(texto(lista)).toContain("Nombre recortado en la lista");
        const ficha = await recorrer(`paneladmin_perfiles_ver_${profeLargo.id}`, { guildId: g });
        const textoFicha = textoDe(ficha);
        expect(textoFicha).toContain("Nombre recortado en el título");
        expect(textoFicha).toContain(nombreLargo);
        expect(textoFicha).toContain("### 👤 Nombre");
    });

    test("guardar el formulario vuelve a la ficha con aviso; desde fuera contesta en privado; un ID inválido no guarda", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "raul_02" }, "Raúl");
        const valores = {
            nombre: "Raúl Pérez",
            username: "raul_nuevo",
            discordId: "987654321098765432",
            descripcion: "Nueva descripción",
            notas: "primera\nsegunda",
        };
        const guardado = await formulario(`paneladmin_perfiles_modal_${perfil.id}`, valores, { guildId: g });
        expect(texto(guardado)).toContain("✅ Guardado.");
        expect(texto(guardado)).toContain("### 📝 Descripción\nNueva descripción");
        expect(perfiles.perfilPorId(perfil.id)).toMatchObject({ name: "Raúl Pérez", username: "raul_nuevo" });
        expect(auditoria(g, "duende.perfil.edit")).toBe(1);

        const fuera = await formulario(`paneladmin_perfiles_modal_${perfil.id}`, valores, {
            guildId: g,
            isFromMessage: () => false,
        });
        expect(texto(fuera)).toContain("✅ Guardado.");
        expect(auditoria(g, "duende.perfil.edit")).toBe(2);

        const malo = interaccion({
            customId: `paneladmin_perfiles_modal_${perfil.id}`,
            guildId: g,
            fields: campos({ ...valores, discordId: "no-es-un-id" }),
        });
        await paneladmin.handleModal(malo.client, malo);
        expect(ultimo(malo.reply).content).toMatch(/^❌/);
        expect(perfiles.perfilPorId(perfil.id).name).toBe("Raúl Pérez");
    });

    test("borrar pide confirmación, cancelar vuelve a la ficha, confirmar borra y vuelve; repetir no audita de más", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "ana" }, "Ana");
        const confirmar = await pulsar(`paneladmin_perfiles_borrar_${perfil.id}`, { guildId: g });
        expect(texto(confirmar)).toContain("¿Borrar el perfil entero de **Ana**");
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining([
                `paneladmin_perfiles_borrarok_${perfil.id}`,
                `paneladmin_perfiles_volver_${perfil.id}`,
                "paneladmin_perfiles_home",
            ]),
        );
        const cancelado = await pulsar(`paneladmin_perfiles_volver_${perfil.id}`, { guildId: g });
        expect(texto(cancelado)).toContain("### 👤 Nombre\nAna");
        expect(perfiles.perfilPorId(perfil.id)).not.toBeNull();

        await pulsar(`paneladmin_perfiles_borrar_${perfil.id}`, { guildId: g });
        const borrado = await pulsar(`paneladmin_perfiles_borrarok_${perfil.id}`, { guildId: g });
        expect(perfiles.perfilPorId(perfil.id)).toBeNull();
        expect(texto(borrado)).toContain("Perfil borrado");
        expect(ids(borrado)).toContain("paneladmin_perfiles_home");
        expect(auditoria(g, "duende.perfil.delete")).toBe(1);

        const repetido = await pulsar(`paneladmin_perfiles_borrarok_${perfil.id}`, { guildId: g });
        expect(texto(repetido)).toContain("Ese perfil ya no existe.");
        expect(ids(repetido)).toContain("paneladmin_perfiles_home");
        expect(auditoria(g, "duende.perfil.delete")).toBe(1);

        const perdido = await pulsar("paneladmin_perfiles_ver_999999", { guildId: g });
        expect(texto(perdido)).toContain("Ese perfil ya no existe.");
        expect(texto(perdido)).not.toContain("Perfil borrado");
    });

    test("elegir en lista y otra persona: selector paginado, persona nueva crea perfil y 30 perfiles se paginan", async () => {
        const g = nuevoServidor();
        for (let k = 0; k < 30; k++) {
            perfiles.asegurarPerfil(
                { id: String(300000000000000000n + BigInt(k)), username: `u${String(k).padStart(2, "0")}` },
                `Persona ${String(k).padStart(2, "0")}`,
            );
        }
        const vistas = await recorrer("paneladmin_perfiles_home", { guildId: g });
        expect(vistas.length).toBe(5);
        expect(textoDe(vistas)).toContain("Página 5/5");
        expect(textoDe(vistas)).toContain("Persona 00");
        expect(textoDe(vistas)).toContain("Persona 29");

        const selector = await pulsar("paneladmin_perfiles_elegir", { guildId: g });
        expect(selects(selector)[0].options).toHaveLength(25);
        const segunda = await pulsar("paneladmin_perfiles_pick_p_1", { guildId: g });
        expect(selects(segunda)[0].options).toHaveLength(5);
        const elegida = String(selects(segunda)[0].options[0].value);
        const ficha = await seleccionar("paneladmin_perfiles_pick", [elegida], { guildId: g });
        expect(texto(ficha)).toContain("### 👤 Nombre\nPersona 25");

        const nueva = await elegirUsuario(
            "paneladmin_perfiles_user",
            { id: "400000000000000000", username: "nueva", globalName: "Nueva" },
            { guildId: g },
        );
        expect(perfiles.perfilPorDiscordId("400000000000000000")).toMatchObject({ name: "Nueva", username: "nueva" });
        expect(texto(nueva)).toContain("Perfil creado");
        expect(auditoria(g, "duende.perfil.create")).toBe(1);
    });

    test("sin permiso de admin no abre ficha, no guarda ni borra", async () => {
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "ana" }, "Ana");
        for (const id of [
            "paneladmin_perfiles_home",
            `paneladmin_perfiles_ver_${perfil.id}`,
            `paneladmin_perfiles_borrar_${perfil.id}`,
            `paneladmin_perfiles_borrarok_${perfil.id}`,
        ]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.editReply).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: `paneladmin_perfiles_modal_${perfil.id}`,
            guildId: g,
            admin: false,
            fields: campos({ nombre: "Cambio", username: "", discordId: "", descripcion: "", notas: "" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(perfiles.perfilPorId(perfil.id).name).toBe("Ana");

        const sel = interaccion({ customId: "paneladmin_perfiles_pick", guildId: g, admin: false, values: [String(perfil.id)] });
        await paneladmin.handleStringSelect(sel.client, sel);
        expect(ultimo(sel.reply).content).toBe("No tienes permisos.");
        expect(auditoria(g, "consulta.perfil")).toBe(0);
    });
});

describe("🗣️ Pronunciación por filas", () => {
    test("sin entradas sale en V2 con aviso y cambiar/quitar deshabilitados", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_duende_dicc", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("Todavía no hay entradas: la voz suena igual que siempre.");
        expect(boton(p, "paneladmin_cfg_duende_dicc_add").disabled).toBe(false);
        expect(boton(p, "paneladmin_cfg_duende_dicc_edit").disabled).toBe(true);
        expect(boton(p, "paneladmin_cfg_duende_dicc_remove").disabled).toBe(true);
        expect(ids(p).some((id) => id.startsWith("paneladmin_cfg_duende_dicc_editrow_"))).toBe(false);
    });

    test("cada entrada en su fila con su acción; editar desde la fila guarda, audita y vuelve a la página de la entrada", async () => {
        const g = nuevoServidor();
        for (let k = 0; k < 12; k++)
            vozDiccionario.guardar(g, { escrito: `palabra ${String(k).padStart(2, "0")}`, pronunciado: `sonido ${k}` });
        const lista = await pulsar("paneladmin_cfg_duende_dicc", { guildId: g });
        expect(texto(lista)).toContain("Página 1/3");
        expect(texto(lista)).toContain("palabra 00 → sonido 0");
        const rowId = ids(lista).find((id) => id.startsWith("paneladmin_cfg_duende_dicc_editrow_"));
        expect(rowId).toBeDefined();
        const modal = await abrirModal(rowId, { guildId: g });
        expect(modal.data.custom_id).toMatch(/^paneladmin_cfg_duende_dicc_edit_modal_\d+$/);
        const entradaId = modal.data.custom_id.replace("paneladmin_cfg_duende_dicc_edit_modal_", "");

        const pagina2 = await pulsar("paneladmin_cfg_duende_dicc_p_1", { guildId: g });
        const rowPagina2 = ids(pagina2).find((id) => id.startsWith("paneladmin_cfg_duende_dicc_editrow_"));
        const idPagina2 = (await abrirModal(rowPagina2, { guildId: g })).data.custom_id.replace(
            "paneladmin_cfg_duende_dicc_edit_modal_",
            "",
        );
        const original = vozDiccionario.obtener(g, idPagina2);
        const guardado = await formulario(
            `paneladmin_cfg_duende_dicc_edit_modal_${idPagina2}`,
            { escrito: original.escrito, pronunciado: "nuevo sonido" },
            { guildId: g },
        );
        expect(texto(guardado)).toContain("ahora se pronuncia «nuevo sonido»");
        expect(texto(guardado)).toContain("Página 2/3");
        expect(vozDiccionario.obtener(g, idPagina2).pronunciado).toBe("nuevo sonido");
        expect(auditoria(g, "duende.diccionario.edit")).toBe(1);
        expect(entradaId).not.toBe(idPagina2);
    });

    test("añadir desde el formulario guarda, audita y vuelve a la página de la entrada nueva; tope de 50", async () => {
        const g = nuevoServidor();
        for (let k = 0; k < 12; k++)
            vozDiccionario.guardar(g, { escrito: `palabra ${String(k).padStart(2, "0")}`, pronunciado: `sonido ${k}` });
        const guardado = await formulario(
            "paneladmin_cfg_duende_dicc_add_modal",
            { escrito: "zzz nueva", pronunciado: "zeta nueva" },
            { guildId: g },
        );
        expect(texto(guardado)).toContain("Añadida **zzz nueva** → «zeta nueva»");
        expect(texto(guardado)).toContain("Página 3/3");
        expect(auditoria(g, "duende.diccionario.add")).toBe(1);

        const lleno = nuevoServidor();
        for (let k = 0; k < vozDiccionario.MAX_ENTRADAS; k++) {
            vozDiccionario.guardar(lleno, { escrito: `m${k}`, pronunciado: `p${k}` });
        }
        const i = interaccion({ customId: "paneladmin_cfg_duende_dicc_add", guildId: lleno });
        await paneladmin.handleButton(i.client, i);
        expect(ultimo(i.reply).content).toBe(`❌ El diccionario ya tiene ${vozDiccionario.MAX_ENTRADAS} entradas.`);
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("quitar pide confirmación, cancelar no borra, confirmar borra y vuelve; repetir o una entrada ya borrada avisa sin auditar de más", async () => {
        const g = nuevoServidor();
        const entradas = [];
        for (let k = 0; k < 12; k++) {
            entradas.push(
                vozDiccionario.guardar(g, { escrito: `palabra ${String(k).padStart(2, "0")}`, pronunciado: `sonido ${k}` }).entrada,
            );
        }
        const elegida = entradas[8]; // página 2
        const selector = await pulsar("paneladmin_cfg_duende_dicc_remove", { guildId: g });
        expect(selects(selector)[0].options).toHaveLength(12);
        const confirmar = await seleccionar("paneladmin_cfg_duende_dicc_remove_sel", [String(elegida.id)], { guildId: g });
        expect(vozDiccionario.obtener(g, elegida.id)).not.toBeNull();
        expect(texto(confirmar)).toContain(`¿Quitar **${elegida.escrito}** → «${elegida.pronunciado}»?`);
        expect(auditoria(g, "duende.diccionario.remove")).toBe(0);
        const cancelarId = ids(confirmar).find((id) => id.startsWith("paneladmin_cfg_duende_dicc_removecancel_"));
        const cancelado = await pulsar(cancelarId, { guildId: g });
        expect(texto(cancelado)).toContain("No se ha quitado nada");
        expect(vozDiccionario.obtener(g, elegida.id)).not.toBeNull();
        expect(auditoria(g, "duende.diccionario.remove")).toBe(0);

        const confirmar2 = await seleccionar("paneladmin_cfg_duende_dicc_remove_sel", [String(elegida.id)], { guildId: g });
        const confirmarId = ids(confirmar2).find((id) => id.startsWith("paneladmin_cfg_duende_dicc_removeok_"));
        const borrado = await pulsar(confirmarId, { guildId: g });
        expect(vozDiccionario.obtener(g, elegida.id)).toBeNull();
        expect(texto(borrado)).toContain(`Quitada **${elegida.escrito}**`);
        expect(texto(borrado)).toContain("Página 2/3");
        expect(auditoria(g, "duende.diccionario.remove")).toBe(1);

        const repetido = await pulsar(confirmarId, { guildId: g });
        expect(texto(repetido)).toContain("Esa entrada ya no existe.");
        expect(auditoria(g, "duende.diccionario.remove")).toBe(1);

        const borradaAntes = entradas[0];
        db.prepare("DELETE FROM voz_diccionario WHERE guildId = ? AND id = ?").run(g, borradaAntes.id);
        const filaVieja = await pulsar(`paneladmin_cfg_duende_dicc_editrow_${borradaAntes.id}`, { guildId: g });
        expect(texto(filaVieja)).toContain("Esa entrada ya no existe.");
        expect(ids(filaVieja)).toContain("paneladmin_cfg_duende_dicc_add");
        const selectorViejo = await seleccionar("paneladmin_cfg_duende_dicc_remove_sel", [String(borradaAntes.id)], { guildId: g });
        expect(texto(selectorViejo)).toContain("Esa entrada ya no existe.");
    });

    test("50 entradas largas se paginan enteras en V2 y el selector heredado sigue paginado con etiquetas válidas", async () => {
        const g = nuevoServidor();
        const creadas = [];
        for (let i = 0; i < 50; i++) {
            const escrito = (String(i).padStart(2, "0") + "e".repeat(48)).slice(0, vozDiccionario.MAX_ESCRITO);
            const pronunciado = ("p".repeat(95) + String(i).padStart(5, "0")).slice(0, vozDiccionario.MAX_PRONUNCIADO);
            expect(vozDiccionario.guardar(g, { escrito, pronunciado }).ok).toBe(true);
            creadas.push({ escrito, pronunciado });
        }
        const vistas = await recorrer("paneladmin_cfg_duende_dicc", { guildId: g });
        expect(vistas.length).toBe(10);
        const todo = textoDe(vistas);
        for (const c of creadas) expect(todo).toContain(`${c.escrito} → ${c.pronunciado}`);
        expect(todo).toContain("Página 1/10");
        expect(todo).toContain("Página 10/10");
        for (const vista of vistas) comprobarV2(vista);

        const elegir = await recorrer("paneladmin_cfg_duende_dicc_edit", { guildId: g });
        expect(elegir.length).toBe(2);
        const opciones = elegir.flatMap((v) => selects(v).flatMap((s) => s.options));
        expect(opciones).toHaveLength(50);
        for (const opcion of opciones) expect(opcion.label.length).toBeLessThanOrEqual(100);
        for (const vista of elegir) comprobarV2(vista);
    });

    test("sin permiso de admin no abre ni cambia ni borra nada", async () => {
        const g = nuevoServidor();
        const entrada = vozDiccionario.guardar(g, { escrito: "Ana", pronunciado: "Anita" }).entrada;
        for (const id of [
            "paneladmin_cfg_duende_dicc",
            "paneladmin_cfg_duende_dicc_add",
            `paneladmin_cfg_duende_dicc_editrow_${entrada.id}`,
            `paneladmin_cfg_duende_dicc_removeok_${entrada.id}`,
        ]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.editReply).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: "paneladmin_cfg_duende_dicc_add_modal",
            guildId: g,
            admin: false,
            fields: campos({ escrito: "Hack", pronunciado: "Hack" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        const sel = interaccion({
            customId: "paneladmin_cfg_duende_dicc_remove_sel",
            guildId: g,
            admin: false,
            values: [String(entrada.id)],
        });
        await paneladmin.handleStringSelect(sel.client, sel);
        expect(ultimo(sel.reply).content).toBe("No tienes permisos.");
        expect(vozDiccionario.obtener(g, entrada.id)).not.toBeNull();
        expect(auditoria(g, "duende.diccionario.remove")).toBe(0);
    });
});

describe("Cabeceras sin subtítulos cortados", () => {
    test("los subtítulos de Niveles → Usuarios, Probabilidad por canal y las pantallas nuevas se leen enteros", async () => {
        const vistos = [];
        dibujoAdmin.renderizarCabecera.mockImplementation(async (datos) => {
            vistos.push(datos);
            return Buffer.from("png-falso");
        });
        const g = nuevoServidor();
        const perfil = perfiles.asegurarPerfil({ id: "123456789012345678", username: "ana" }, "Ana");
        const pantallas = [
            ["paneladmin_levels_users", g],
            ["paneladmin_cfg_duende_prob", g],
            ["paneladmin_apodos_home", g],
            ["paneladmin_perfiles_home", g],
            [`paneladmin_perfiles_ver_${perfil.id}`, g],
            ["paneladmin_cfg_duende_dicc", g],
        ];
        for (const [id, guildId] of pantallas) await pulsar(id, { guildId });
        expect(vistos).toHaveLength(pantallas.length);
        for (const datos of vistos) {
            const ajustado = ajustarTexto(datos.detalle, { maxAncho: 430, max: 19, min: 14 });
            expect({ detalle: datos.detalle, texto: ajustado.texto }).toEqual({ detalle: datos.detalle, texto: datos.detalle });
            expect(datos.detalle).not.toContain("…");
        }
        expect(vistos.map((v) => v.detalle)).toEqual(
            expect.arrayContaining(["Ajustar, resetear y multiplicador de XP", "Cuánto contesta el Duende en cada canal"]),
        );
    });
});
