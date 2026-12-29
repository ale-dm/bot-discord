// 📝 Añadir desde ⚙️ Opciones en V2 (#860): Decir, Proponer, YouTube, vista previa y tokens.
const { ComponentType, MessageFlags } = require("discord.js");
const { COLOR_AZUL } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const formularios = require("../src/panelSonidos/opciones/formularios");
const importar = require("../src/panelSonidos/opciones/importar");
const sonidosXp = require("../src/systems/sonidos/xp");
const xpSystem = require("../src/systems/xpSystem");

const G = "g-opciones-anadir";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const EFIMERO = MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));

function interaccion(customId = "", extra = {}) {
    const permisos = extra.permisos ?? { has: (p) => Boolean(extra.admin && p === "Administrator") };
    const guildId = extra.guildId === undefined ? G : extra.guildId;
    const userId = extra.userId ?? "u1";
    return {
        guildId,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            id: userId,
            displayName: extra.nombre ?? "Ana",
            // Dos personas en el canal (como para que un sonido dé XP de verdad si algún flujo lo intentara).
            voice: { channel: extra.voz ? { id: extra.voz, members: { filter: () => ({ size: 2 }) } } : null },
            roles: { cache: new Set(), permissions: permisos },
        },
        memberPermissions: permisos,
        guild: { id: guildId, members: { me: { voice: { channelId: null } } } },
        fields: {
            getTextInputValue: (id) => extra.campos?.[id] ?? "",
            getStringSelectValues: (id) => extra.selects?.[id] ?? [],
            getUploadedFiles: (id) => extra.archivos?.[id] ?? { first: () => undefined },
        },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "aviso" })),
        showModal: jest.fn(async () => {}),
    };
}

const impFake = (extra = {}) => ({
    preparar: jest.fn(() => "tok"),
    obtener: jest.fn(() => null),
    confirmar: jest.fn(() => ({ ok: true, nombre: "Clip", propuesto: false })),
    descartar: jest.fn(),
    ...extra,
});

beforeEach(() => {
    importar._reiniciar();
    sonidosXp._reiniciar();
});

afterEach(() => {
    importar._reiniciar();
    jest.restoreAllMocks();
});

describe("Decir y Proponer en V2 (#860)", () => {
    test("el modal de Decir lleva frase con el máximo de la persona y voz global marcada", () => {
        const m = formularios
            .modalDecir(G, "u1", {
                vozAjustes: { vozGlobal: () => ({ voz: "es-ES-ElviraNeural" }) },
                frases: { maximoDe: () => 123 },
            })
            .toJSON();
        expect(m.custom_id).toBe("snd_modal_decir");
        expect(m.title).toBe("🗣️ Decir algo");
        const frase = m.components.flatMap((c) => (c.component?.custom_id === "frase" ? [c.component] : []));
        expect(frase[0]).toMatchObject({ max_length: 123, required: true });
        const voz = m.components.flatMap((c) => (c.component?.custom_id === "voz" ? [c.component] : []));
        expect(voz[0].type).toBe(ComponentType.StringSelect);
        expect(voz[0].options.find((o) => o.value === "es-ES-ElviraNeural").default).toBe(true);
        expect(voz[0].options.some((o) => o.value === "es-ES-AlvaroNeural")).toBe(true);
    });

    test("Decir avisa en Sonando ahora al empezar y no da XP", async () => {
        const espiaXp = jest.spyOn(xpSystem, "addXp").mockResolvedValue({});
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const decir = jest.fn(async (guildId, canal, datos, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const texto = "Una frase muy larga que hay que resumir en cuarenta caracteres o más";
        const i = interaccion("snd_modal_decir", {
            voz: "voz-1",
            campos: { frase: texto },
            selects: { voz: ["es-ES-AlvaroNeural"] },
        });
        await formularios.decir(i, { frases: { decir }, sonando: { anunciar } });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(decir).toHaveBeenCalledWith(
            G,
            expect.objectContaining({ id: "voz-1" }),
            { texto, voz: "es-ES-AlvaroNeural", userId: "u1", autor: "Ana" },
            expect.any(Object),
        );
        expect(anunciar).toHaveBeenCalledWith({
            guildId: G,
            sonidoId: null,
            nombre: `🗣️ «${texto.slice(0, 40)}…»`,
            quien: "Ana",
        });
        expect(fin).toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(espiaXp).not.toHaveBeenCalled();
    });

    test("Decir dice el fallo en privado y sin mensaje se queda igual", async () => {
        const i = interaccion("snd_modal_decir", {
            campos: { frase: "Hola" },
            selects: { voz: ["es-ES-AlvaroNeural"] },
        });
        await formularios.decir(i, {
            frases: { decir: async () => ({ ok: false, motivo: "No pude generar la voz." }) },
            sonando: { anunciar: jest.fn() },
        });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.followUp.mock.calls[0][0]).toEqual({ content: "❌ No pude generar la voz.", flags: EFIMERO });
    });

    test("el modal de Proponer pide nombre y un archivo obligatorio", () => {
        const m = formularios.modalProponer().toJSON();
        expect(m.custom_id).toBe("snd_modal_proponer");
        const nombre = m.components.flatMap((c) => (c.component?.custom_id === "nombre" ? [c.component] : []));
        expect(nombre[0]).toMatchObject({ max_length: 32, required: true });
        const archivo = m.components.flatMap((c) => (c.component?.custom_id === "archivo" ? [c.component] : []));
        expect(archivo[0]).toMatchObject({ type: ComponentType.FileUpload, min_values: 1, max_values: 1, required: true });
    });

    test("Proponer envía el archivo subido a propuestas y contesta en privado", async () => {
        const proponer = jest.fn(async () => ({ ok: true, propuesta: { nombre: "Nuevo" } }));
        const i = interaccion("snd_modal_proponer", {
            campos: { nombre: "Nuevo" },
            archivos: { archivo: { first: () => ({ name: "sonido.mp3", url: "https://cdn/sonido.mp3", size: 1234 }) } },
        });
        await formularios.enviarPropuesta(i, { propuestas: { proponer } });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(proponer).toHaveBeenCalledWith(G, {
            nombre: "Nuevo",
            archivo: { nombreArchivo: "sonido.mp3", url: "https://cdn/sonido.mp3", tamano: 1234 },
            userId: "u1",
        });
        expect(i.editReply).toHaveBeenCalledWith("📥 **Nuevo** enviado. Cuando un admin lo revise, te aviso por DM.");
    });

    test("Proponer sin archivo o con error lo dice en privado", async () => {
        const proponer = jest.fn(async () => ({ ok: false, motivo: "Nombre repetido." }));
        const sinArchivo = interaccion("snd_modal_proponer", { campos: { nombre: "Nuevo" } });
        await formularios.enviarPropuesta(sinArchivo, { propuestas: { proponer } });
        expect(sinArchivo.editReply).toHaveBeenCalledWith("❌ No llegó ningún archivo.");
        expect(proponer).not.toHaveBeenCalled();

        const mal = interaccion("snd_modal_proponer", {
            campos: { nombre: "Nuevo" },
            archivos: { archivo: { first: () => ({ name: "x.mp3", url: "https://cdn/x", size: 1 }) } },
        });
        await formularios.enviarPropuesta(mal, { propuestas: { proponer } });
        expect(mal.editReply).toHaveBeenCalledWith("❌ Nombre repetido.");
    });
});

describe("YouTube y vista previa en V2 (#860)", () => {
    test("el modal de YouTube tiene enlace, desde, hasta y nombre", () => {
        const m = importar.modalYoutube().toJSON();
        expect(m.custom_id).toBe("snd_modal_yt");
        expect(m.title).toBe("📺 Sonido desde YouTube");
        expect(m.components.map((c) => c.component.custom_id)).toEqual(["enlace", "inicio", "fin", "nombre"]);
    });

    test("YouTube valida enlace, tramo y nombre antes de descargar", async () => {
        const descargarTramo = jest.fn();
        const base = { enlace: "https://youtu.be/abc", inicio: "1:23", fin: "1:30", nombre: "Clip" };
        for (const [cambio, esperado] of [
            [{ enlace: "https://ejemplo.com/x" }, "❌ Pega un enlace de YouTube que empiece por https://."],
            [{ inicio: "xx" }, "❌ No entiendo el minuto de inicio (vale «83» o «1:23»)."],
            [{ nombre: "" }, "❌ El nombre no puede estar vacío."],
        ]) {
            const i = interaccion("snd_modal_yt", { campos: { ...base, ...cambio } });
            await importar.enviarYoutube(i, { descargarTramo, importar: impFake() });
            expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
            expect(i.editReply.mock.calls[0][0]).toContain("❌");
            if (cambio.nombre === undefined) expect(i.editReply.mock.calls[0][0]).toBe(esperado);
        }
        expect(descargarTramo).not.toHaveBeenCalled();
    });

    test("YouTube descarga y pinta la vista previa V2 con el adjunto referenciado y Proponer para no admin", async () => {
        const datos = Buffer.from("audio");
        const imp = impFake();
        const descargarTramo = jest.fn(async () => ({ ok: true, datos }));
        const i = interaccion("snd_modal_yt", {
            campos: { enlace: "https://youtu.be/abc", inicio: "83", fin: "90", nombre: "Mi sonido" },
        });
        await importar.enviarYoutube(i, { descargarTramo, importar: imp, ventajas: { tiene: () => false } });
        expect(descargarTramo).toHaveBeenCalledWith(expect.objectContaining({ enlace: "https://youtu.be/abc", inicio: 83, duracion: 7 }));
        expect(imp.preparar).toHaveBeenCalledWith(G, "u1", { nombre: "Mi sonido", datos });
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload.flags & EFIMERO).toBe(0);
        expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(json(payload).components[0]).toMatchObject({ type: ComponentType.Container, accent_color: COLOR_AZUL });
        expect(hijos(payload).map((c) => c.type)).toEqual([ComponentType.TextDisplay, ComponentType.File, ComponentType.ActionRow]);
        expect(hijos(payload)[1]).toEqual({ type: 13, file: { url: "attachment://Mi-sonido.mp3" } });
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toBe("Mi-sonido.mp3");
        expect(textos(payload)[0]).toContain("👂 **Mi sonido** · escúchalo antes de añadirlo.");
        const fila = botones(payload);
        expect(fila.map((b) => b.custom_id)).toEqual(["snd_imp_play_tok", "snd_imp_ok_tok", "snd_imp_no_tok"]);
        expect(fila.map((b) => b.label)).toEqual(["▶ Soltar en el canal", "📥 Proponer", "Descartar"]);
        expect(payload.components.length).toBe(1);
        expect(contarComponentes(payload)).toBe(7);
    });

    test("la vista previa quita acentos del adjunto y coincide con attachment:// del FileBuilder", () => {
        const imp = impFake();
        for (const [nombre, archivoEsperado] of [
            ["Bebé", "Bebe.mp3"],
            ["Diciembre (Árabe)", "Diciembre-Arabe.mp3"],
        ]) {
            const i = interaccion("snd_modal_yt");
            const p = importar.vistaPrevia(i, nombre, Buffer.from("x"), { importar: imp, ventajas: { tiene: () => false } });
            expect(p.files[0].name).toBe(archivoEsperado);
            const componenteFile = hijos(p).find((c) => c.type === ComponentType.File);
            expect(componenteFile).toEqual({
                type: 13,
                file: { url: `attachment://${archivoEsperado}` },
            });
            expect(componenteFile.file.url).toBe(`attachment://${p.files[0].name}`);
            expect(textos(p)[0]).toContain(`👂 **${nombre}**`);
        }
    });

    test("la vista previa guarda directo a admins o desde la ventaja sin_aprobacion", () => {
        const imp = impFake({ preparar: jest.fn(() => "t2") });
        const admin = interaccion("snd_modal_yt", { admin: true });
        const p1 = importar.vistaPrevia(admin, "Clip", Buffer.from("x"), { importar: imp });
        expect(botones(p1).find((b) => b.custom_id === "snd_imp_ok_t2").label).toBe("💾 Guardar");
        const ventaja = interaccion("snd_modal_yt");
        const p2 = importar.vistaPrevia(ventaja, "Clip", Buffer.from("x"), {
            importar: imp,
            ventajas: { tiene: () => true },
        });
        expect(botones(p2).find((b) => b.custom_id === "snd_imp_ok_t2").label).toBe("💾 Guardar");
        const normal = interaccion("snd_modal_yt");
        const p3 = importar.vistaPrevia(normal, "Clip", Buffer.from("x"), {
            importar: imp,
            ventajas: { tiene: () => false },
        });
        expect(botones(p3).find((b) => b.custom_id === "snd_imp_ok_t2").label).toBe("📥 Proponer");
    });

    test("YouTube no permite dos descargas a la vez de la misma persona", async () => {
        let resolver;
        const pendiente = new Promise((resolve) => {
            resolver = resolve;
        });
        const imp = impFake({ ventajas: { tiene: () => false } });
        const primero = interaccion("snd_modal_yt");
        const segundo = interaccion("snd_modal_yt");
        const p1 = importar.traer(primero, "Uno", () => pendiente, { importar: imp, ventajas: { tiene: () => false } });
        await importar.traer(segundo, "Dos", async () => ({ ok: true, datos: Buffer.from("x") }), {
            importar: imp,
            ventajas: { tiene: () => false },
        });
        expect(segundo.editReply).toHaveBeenCalledWith("Ya estoy descargando otro tuyo: espera un momento.");
        resolver({ ok: true, datos: Buffer.from("audio") });
        await p1;
        expect(primero.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
    });
});

describe("botones snd_imp_* de la vista previa (#860)", () => {
    const p = { guildId: G, userId: "u1", nombre: "Clip", datos: Buffer.from("x") };

    test("token ajeno, caducado o de otro servidor avisa en privado", async () => {
        for (const imp of [impFake({ obtener: () => null }), impFake({ obtener: () => ({ ...p, guildId: "otro" }) })]) {
            const i = interaccion("snd_imp_ok_tok");
            await importar.manejar(i, { importar: imp });
            expect(i.reply.mock.calls[0][0]).toEqual({ content: "❌ Ha caducado: vuelve a buscarlo.", flags: EFIMERO });
            expect(imp.confirmar).not.toHaveBeenCalled();
            expect(imp.descartar).not.toHaveBeenCalled();
        }
    });

    test("Soltar en el canal suena, anuncia con Sonando ahora y no da XP", async () => {
        const espiaXp = jest.spyOn(xpSystem, "addXp").mockResolvedValue({});
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const imp = impFake({ obtener: () => p });
        const directo = {
            motivoNoPuede: jest.fn(() => null),
            soltarDatos: jest.fn(async (guildId, canal, datos, deps) => {
                deps.alEmpezar();
                return { ok: true };
            }),
        };
        const i = interaccion("snd_imp_play_tok", { voz: "voz-1" });
        await importar.manejar(i, { importar: imp, directo, sonando: { anunciar } });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(directo.soltarDatos).toHaveBeenCalledWith(
            G,
            expect.objectContaining({ id: "voz-1" }),
            { clave: "suelto:u1", datos: p.datos },
            expect.objectContaining({ alEmpezar: expect.any(Function) }),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: "suelto:u1", nombre: "Clip", quien: "Ana" });
        expect(fin).toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(espiaXp).not.toHaveBeenCalled();
    });

    test("Soltar sin permiso o si falla lo dice en privado", async () => {
        const sinPermiso = interaccion("snd_imp_play_tok");
        await importar.manejar(sinPermiso, {
            importar: impFake({ obtener: () => p }),
            directo: { motivoNoPuede: () => "Los sonidos de fuera son solo para <@&r1>." },
        });
        expect(sinPermiso.reply.mock.calls[0][0]).toEqual({
            content: "🔒 Los sonidos de fuera son solo para <@&r1>.",
            flags: EFIMERO,
        });
        expect(sinPermiso.deferUpdate).not.toHaveBeenCalled();

        const fallo = interaccion("snd_imp_play_tok");
        await importar.manejar(fallo, {
            importar: impFake({ obtener: () => p }),
            directo: { motivoNoPuede: () => null, soltarDatos: async () => ({ ok: false, motivo: "Entra en un canal de voz." }) },
        });
        expect(fallo.followUp.mock.calls[0][0]).toEqual({ content: "❌ Entra en un canal de voz.", flags: EFIMERO });
    });

    test("Guardar confirma como admin o ventaja y actualiza el mensaje V2 al añadirlo", async () => {
        for (const [extra, depsExtra, adminEsperado] of [
            [{ admin: true }, {}, true],
            [{}, { ventajas: { tiene: () => true } }, true],
            [{}, { ventajas: { tiene: () => false } }, false],
        ]) {
            const imp = impFake({
                obtener: () => p,
                confirmar: jest.fn(() => ({ ok: true, nombre: "Clip", propuesto: !adminEsperado })),
            });
            const i = interaccion("snd_imp_ok_tok", extra);
            await importar.manejar(i, { importar: imp, ...depsExtra });
            expect(imp.confirmar).toHaveBeenCalledWith("tok", "u1", { admin: adminEsperado });
            const payload = i.update.mock.calls[0][0];
            expect(payload.flags).toBe(PRIVADO);
            expect(payload).not.toHaveProperty("content");
            expect(payload).not.toHaveProperty("embeds");
            expect(payload.attachments).toEqual([]);
            expect(contarComponentes(payload)).toBe(2);
            expect(textos(payload)[0]).toBe(
                adminEsperado ? "✅ **Clip** añadido al panel." : "📥 **Clip** enviado. Cuando un admin lo revise, te aviso por DM.",
            );
        }
    });

    test("Guardar con error avisa en privado y Descartar actualiza el mensaje", async () => {
        const imp = impFake({ obtener: () => p, confirmar: () => ({ ok: false, motivo: "Ha caducado: vuelve a buscarlo." }) });
        const mal = interaccion("snd_imp_ok_tok");
        await importar.manejar(mal, { importar: imp });
        expect(mal.reply.mock.calls[0][0]).toEqual({ content: "❌ Ha caducado: vuelve a buscarlo.", flags: EFIMERO });

        const descartar = interaccion("snd_imp_no_tok");
        await importar.manejar(descartar, { importar: imp });
        expect(imp.descartar).toHaveBeenCalledWith("tok");
        const payload = descartar.update.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(payload).not.toHaveProperty("content");
        expect(payload.attachments).toEqual([]);
        expect(textos(payload)[0]).toBe("Descartado.");
    });
});

function contarComponentes(payload) {
    const contar = (nodo) => {
        const d = nodo && typeof nodo.toJSON === "function" ? nodo.toJSON() : nodo;
        if (!d || typeof d !== "object") return 0;
        const propios = typeof d.type === "number" ? 1 : 0;
        return (
            propios +
            (Array.isArray(d.components) ? d.components.reduce((s, h) => s + contar(h), 0) : 0) +
            (d.accessory ? contar(d.accessory) : 0)
        );
    };
    return contar(payload);
}
