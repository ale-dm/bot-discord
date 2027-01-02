// 🎨 Base visual V2 del panel admin (#1345): cabeceras dibujadas por sección, límites de cada pantalla, respaldo
// sin imagen, nombres de servidor largos o vacíos, ediciones que sustituyen o limpian el adjunto (también al pasar
// a una pantalla clásica por el adaptador) y piezas de filas, vuelta, botones extra y paginación.
const { MessageFlags, EmbedBuilder } = require("discord.js");
const dibujo = require("../src/adminPanel/dibujo");
const admin = require("../src/adminPanel/pantallaAdmin");
const { interaccionV2 } = require("../src/paneles/v2");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones } = require("./helpers/v2");

const EPHEMERAL = MessageFlags.Ephemeral;
const SECCIONES = Object.keys(dibujo.CABECERAS);

function interaccionAdmin(extra = {}) {
    const { message: extraMessage, ...resto } = extra;
    return {
        customId: "paneladmin_prueba",
        guildId: "g-admin-visual",
        guild: {
            id: "g-admin-visual",
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        user: { id: "admin", username: "admin", tag: "admin#1" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        message: { id: "msg-1", flags: FLAG_V2, attachments: [], components: [], ...extraMessage },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...resto,
    };
}

function comprobarLimites(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    expect({ nombre, suma: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, suma: true });
    return payload;
}

beforeEach(() => {
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("las cabeceras de las secciones se dibujan fijas, con sus textos y sin emojis ni barrido", () => {
    for (const [seccion, base] of Object.entries(dibujo.CABECERAS)) {
        const svg = dibujo.dibujarCabecera({ seccion, gremio: "Bosque Encantado 🌳" });
        expect(svg).toContain("<svg");
        expect(svg).toContain(base.titulo);
        expect(svg).toContain("Bosque Encantado");
        expect(svg).not.toContain("🌳");
        expect(svg).not.toContain("barridoClip");
        expect(svg).not.toContain("<animate");
    }
    for (const icono of Object.keys(dibujo.ICONOS)) {
        expect(dibujo.dibujarCabecera({ seccion: "config", icono })).toContain("<svg");
    }
    expect(dibujo.resolverSeccion("plex")).toBe("comunidad");
    expect(dibujo.dibujarCabecera({ seccion: "desconocida" })).toContain("<svg");

    const largo = dibujo.dibujarCabecera({ seccion: "banco", titulo: "T".repeat(200), detalle: "D".repeat(300), gremio: "G".repeat(300) });
    expect(largo).toContain("…");
    expect(largo).not.toContain("T".repeat(100));
    expect(dibujo.dibujarCabecera({ seccion: "config", gremio: "" })).toContain("CONFIGURACIÓN GLOBAL");
});

test("las cabeceras se renderizan a PNG de 700 px (portada 210 y sección 168)", async () => {
    const portada = await dibujo.renderizarCabecera({ seccion: "portada", gremio: "Bosque Encantado" });
    expect(portada.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(portada.readUInt32BE(16)).toBe(dibujo.ANCHO);
    expect(portada.readUInt32BE(20)).toBe(dibujo.ALTO_PORTADA);
    const banco = await dibujo.renderizarCabecera({ seccion: "banco" });
    expect(banco.readUInt32BE(16)).toBe(dibujo.ANCHO);
    expect(banco.readUInt32BE(20)).toBe(dibujo.ALTO_SECCION);
});

test.each(SECCIONES)("la pantalla de %s cabe en 40 componentes y 4.000 caracteres", (seccion) => {
    const entradas = Array.from({ length: 7 }, (_, i) => ({ id: `s${i}`, titulo: `Entrada ${i}`, resumen: "Resumen ".repeat(8) }));
    const payload = admin.pantallaAdmin({
        seccion,
        gremio: "Servidor con nombre largo ".repeat(10),
        elementos: admin.indiceSecciones({
            titulo: "🗂️ Secciones",
            intro: "Elige qué parte del panel quieres abrir.",
            entradas,
            customIdDe: (e) => `paneladmin_${e.id}`,
        }),
        filas: [admin.filaBotones(admin.boton("paneladmin_a", "Acción A"), admin.boton("paneladmin_b", "Acción B"))],
    });
    comprobarLimites(payload, `sección ${seccion}`);
    expect(payload.components[0].toJSON().accent_color).toBe(0xe3bd68);
    expect(admin.COLOR_ADMIN).toBe(0xe3bd68);
});

test("el nombre de servidor largo se recorta y un servidor sin nombre no deja la línea de gremio", () => {
    const largo = "S".repeat(400);
    const conNombre = admin.pantallaAdmin({ seccion: "niveles", gremio: largo, sinDibujo: true });
    expect(texto(conNombre)).toContain(`-# ${"S".repeat(100)}`);
    expect(texto(conNombre)).not.toContain("S".repeat(101));
    const sinNombre = admin.pantallaAdmin({ seccion: "niveles", gremio: "", sinDibujo: true });
    expect(texto(sinNombre)).toContain("## 📈 Niveles y pase");
    expect(texto(sinNombre)).not.toContain("-# ");
    expect(texto(sinNombre)).not.toMatch(/undefined|null/);
    comprobarLimites(conNombre, "nombre largo");
    comprobarLimites(sinNombre, "sin nombre");
    expect(dibujo.dibujarCabecera({ seccion: "niveles", gremio: largo })).toContain("<svg");
    expect(dibujo.dibujarCabecera({ seccion: "niveles", gremio: "" })).toContain("<svg");
});

test("una edición con dibujo responde antes de dibujar y adjunta la cabecera como PNG", async () => {
    const orden = [];
    const i = interaccionAdmin();
    i.deferUpdate.mockImplementation(async () => {
        orden.push("deferUpdate");
    });
    i.editReply.mockImplementation(async () => {
        orden.push("editReply");
        return { id: "resp" };
    });
    const pintar = jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        return Buffer.from("png-falso");
    });
    await admin.responderPantallaAdmin(
        i,
        () =>
            admin.pantallaAdmin({
                seccion: "banco",
                gremio: "Bosque Encantado",
                elementos: [
                    admin.fila({
                        titulo: "Modificar saldo",
                        resumen: "Sumar o restar monedas",
                        boton: admin.boton("paneladmin_bank_modificar", "Abrir ▸"),
                    }),
                ],
            }),
        { edicion: true },
    );
    expect(orden).toEqual(["deferUpdate", "dibujo", "editReply"]);
    expect(pintar).toHaveBeenCalledTimes(1);
    const payload = i.editReply.mock.calls[0][0];
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(payload.attachments).toEqual([]);
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toMatch(/^paneladmin-banco-[0-9a-f]+\.png$/);
    expect(JSON.stringify(payload.components[0].toJSON())).toContain('"type":12');
    expect(texto(payload)).not.toContain("Banco y economía");
    expect(texto(payload)).toContain("Modificar saldo");
    comprobarLimites(payload, "edición con dibujo");
});

test("si falla el dibujo, la pantalla sale sin imagen y con su título de texto", async () => {
    jest.spyOn(dibujo, "renderizarCabecera").mockRejectedValue(new Error("resvg roto"));
    const i = interaccionAdmin();
    i.deferUpdate.mockImplementation(async () => {});
    await admin.responderPantallaAdmin(
        i,
        () =>
            admin.pantallaAdmin({
                seccion: "banco",
                gremio: "Bosque Encantado",
                elementos: [admin.bloque("Resumen", "Datos del banco")],
            }),
        { edicion: true },
    );
    const payload = i.editReply.mock.calls[0][0];
    expect(payload.files).toBeUndefined();
    expect(payload.attachments).toEqual([]);
    expect(JSON.stringify(payload.components[0].toJSON())).not.toContain('"type":12');
    const t = texto(payload);
    expect(t).toContain("## 🏦 Banco y economía");
    expect(t).toContain("-# Bosque Encantado");
    expect(t).toContain("Resumen");
    comprobarLimites(payload, "respaldo sin imagen");
});

test("una respuesta nueva privada difiere antes de dibujar y edita solo con FLAG_V2", async () => {
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
    const i = interaccionAdmin({ customId: "" });
    await admin.responderPantallaAdmin(i, () => admin.pantallaAdmin({ seccion: "portada", gremio: "Bosque", efimero: true }), {
        edicion: false,
        efimero: true,
    });
    expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
    const payload = i.editReply.mock.calls[0][0];
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.files).toHaveLength(1);
    expect(payload.attachments).toEqual([]);
});

test("una edición sustituye el adjunto anterior y lo limpia si la pantalla nueva no lleva imagen", async () => {
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
    const editados = [];
    const i = interaccionAdmin();
    const msg = i.message;
    i.editReply.mockImplementation(async (payload) => {
        editados.push(payload);
        msg.attachments = payload.files?.length
            ? payload.files.map((f, idx) => ({ id: `att-${editados.length}-${idx}`, filename: f.name }))
            : [...(payload.attachments || [])];
        return { id: "resp" };
    });
    await admin.responderPantallaAdmin(i, () => admin.pantallaAdmin({ seccion: "banco", gremio: "Bosque" }), { edicion: true });
    await admin.responderPantallaAdmin(i, () => admin.pantallaAdmin({ seccion: "niveles", gremio: "Bosque" }), { edicion: true });
    await admin.responderPantallaAdmin(i, () => admin.pantallaAdmin({ seccion: "niveles", sinDibujo: true }), { edicion: true });
    const [primera, segunda, tercera] = editados;
    expect(primera.files[0].name).not.toBe(segunda.files[0].name);
    expect(primera.attachments).toEqual([]);
    expect(segunda.attachments).toEqual([]);
    expect(segunda.attachments).not.toBe(primera.attachments);
    expect(tercera.files).toBeUndefined();
    expect(tercera.attachments).toEqual([]);
    expect(tercera.attachments).not.toBe(segunda.attachments);
    expect(msg.attachments).toEqual([]);
    expect(JSON.stringify(tercera.components[0].toJSON())).not.toContain('"type":12');
    expect(texto(tercera)).toContain("Niveles y pase");
});

test("al pasar de una pantalla con imagen a una clásica, el adaptador limpia el adjunto anterior", async () => {
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
    const conImagen = interaccionAdmin({ customId: "paneladmin_banco" });
    const proxyImagen = interaccionV2(conImagen, { caerAPrivado: true });
    await admin.responderPantallaAdmin(proxyImagen, () => admin.pantallaAdmin({ seccion: "banco", gremio: "Bosque" }), {
        edicion: true,
    });
    const imagen = conImagen.editReply.mock.calls[0][0];
    expect(imagen.files).toHaveLength(1);

    const adjuntoViejo = { id: "adj-1", filename: imagen.files[0].name };
    const clasicaBase = interaccionAdmin({
        customId: "paneladmin_home",
        message: { id: "msg-viejo", flags: 0, content: "", embeds: [], attachments: [adjuntoViejo], components: [] },
    });
    const proxyClasica = interaccionV2(clasicaBase, { caerAPrivado: true });
    await proxyClasica.update({ content: null, embeds: [new EmbedBuilder().setTitle("Panel clásico")], components: [] });
    const clasica = clasicaBase.update.mock.calls[0][0];
    expect(clasica.flags & FLAG_V2).toBe(FLAG_V2);
    expect(clasica.content).toBeNull();
    expect(clasica.embeds).toEqual([]);
    expect(clasica.attachments).toEqual([]);
    expect(clasica.attachments).not.toBe(clasicaBase.message.attachments);
    expect(clasica.files).toBeUndefined();
    expect(texto(clasica)).toContain("Panel clásico");
});

test("la pieza común monta filas con texto y botón, vuelta, botones extra y paginación", () => {
    const paginas = admin.filaPaginas("paneladmin_pag_", { pagina: 1, paginas: 3, total: 10, desde: 4, hasta: 6 });
    const payload = admin.pantallaAdmin({
        seccion: "banco",
        sinDibujo: true,
        gremio: "Bosque Encantado",
        elementos: [
            admin.fila({
                titulo: "Modificar saldo",
                resumen: "Ajusta efectivo, banco o negro",
                boton: admin.boton("paneladmin_bank_modificar", "Abrir ▸"),
            }),
            admin.filaTexto("Texto libre", admin.boton("paneladmin_texto", "Ver ▸")),
            admin
                .indiceSecciones({
                    titulo: "🗂️ Secciones",
                    intro: "Elige",
                    entradas: [{ id: "uno", titulo: "Uno", resumen: "Resumen" }],
                    customIdDe: () => "paneladmin_uno",
                })
                .at(-1),
        ],
        filas: [
            admin.filaVolver(),
            admin.filaBotones(admin.boton("paneladmin_a", "A"), admin.boton("paneladmin_b", "B")),
            ...admin.filasBotones([admin.boton("paneladmin_c", "C"), admin.boton("paneladmin_d", "D")]),
            paginas,
        ],
    });
    comprobarLimites(payload, "piezas de filas");
    expect(ids(payload)).toEqual(
        expect.arrayContaining([
            "paneladmin_bank_modificar",
            "paneladmin_texto",
            "paneladmin_uno",
            "paneladmin_home",
            "paneladmin_a",
            "paneladmin_b",
            "paneladmin_c",
            "paneladmin_d",
            "paneladmin_pag_0",
            "paneladmin_pag_2",
        ]),
    );
    expect(botones(payload).find((b) => b.custom_id === "paneladmin_home").label).toBe("◀ Panel principal");
    const pagTexto = admin.filaPaginasTexto("paneladmin_p_", { pagina: 0, paginas: 2 });
    expect(pagTexto.toJSON().components.map((b) => b.label)).toEqual(["◀", "Página 1/2", "▶"]);
    expect(admin.paginaDeId("paneladmin_pag_", "paneladmin_pag_2")).toBe(2);
    expect(admin.paginaDeLista([1, 2, 3], 0, { tamano: 2 }).items).toEqual([1, 2]);
    const aviso = admin.avisoAdmin("❌ Acción cancelada.");
    expect(texto(aviso)).toBe("❌ Acción cancelada.");
    expect(aviso.flags & EPHEMERAL).toBe(EPHEMERAL);
});
