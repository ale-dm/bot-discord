// 🎙️ Panel /voz (#965, #969) en Components V2: estado, conexión, un panel por canal, cola privada y límites de Discord.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const registro = require("../src/systems/vozPanel");
const { pantallaPanel } = require("../src/paneles/voz/panel");
const { publicar } = require("../src/paneles/voz/publicar");
const { pantallaCola } = require("../src/paneles/voz/cola");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");
const tts = require("../src/systems/tts");

const G = "g-voz-panel";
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
        .flatMap((f) => f.components.filter((c) => c.type === 2));

function interaccion(replyId = "m1", extra = {}) {
    const channelId = extra.channelId ?? "c1";
    return {
        guildId: G,
        channelId,
        channel: { messages: { delete: jest.fn(async () => {}) } },
        user: { id: "u1", username: "ana", globalName: "Ana" },
        member: { displayName: "Ana", voice: { channel: null } },
        reply: jest.fn(async () => ({})),
        fetchReply: jest.fn(async () => ({ id: replyId, channelId, flags: { has: () => false } })),
        ...extra,
    };
}

beforeEach(() => {
    db.prepare("DELETE FROM panel_voz").run();
    tts._reiniciar();
});

afterEach(() => {
    tts._reiniciar();
    jest.restoreAllMocks();
});

const SIN_CONV = { liveDesactivado: () => false, hayConversacionActiva: () => false };
const CONV_APAGADA = { liveDesactivado: () => true, hayConversacionActiva: () => false };
const CONV_ACTIVA = { liveDesactivado: () => false, hayConversacionActiva: () => true };

describe("panel público de /voz (#965, #713)", () => {
    test("es V2, público, sin content ni embeds, con estado, conexión, ✍️ Decir, 🎧 Probar, 📋 Cola, 🎵 Sonidos, 💬 Conversación y 🛡️ Guardia (sin 👂 Escuchar)", () => {
        const p = pantallaPanel(G, SIN_CONV);
        expect(p.flags).toBe(FLAG_V2);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ type: 17, accent_color: 0x3498db });
        expect(textos(p)[0]).toContain("🎙️ **Voz**");
        expect(textos(p)[1]).toBe("🔌 Ahora mismo no estoy en ningún canal.");
        expect(botones(p)).toEqual([
            expect.objectContaining({ custom_id: "voz_entrar", label: "🔌 Entrar", style: 1 }),
            expect.objectContaining({ custom_id: "voz_elegir", label: "📍 Elegir" }),
            expect.objectContaining({ custom_id: "voz_mas_30", label: "+30 min" }),
            expect.objectContaining({ custom_id: "voz_mas_120", label: "+2 h" }),
            expect.objectContaining({ custom_id: "voz_salir", label: "🔌 Salir", style: 4 }),
            expect.objectContaining({ custom_id: "voz_decir", label: "✍️ Decir", style: 1 }),
            expect.objectContaining({ custom_id: "voz_probar", label: "🎧 Probar" }),
            expect.objectContaining({ custom_id: "voz_repetir", label: "🔁 Repetir" }),
            expect.objectContaining({ custom_id: "voz_cola", label: "📋 Cola" }),
            expect.objectContaining({ custom_id: "voz_sonidos", label: "🎵 Sonidos" }),
            expect.objectContaining({ custom_id: "voz_conversacion", label: "💬 Conversación", style: 1 }),
            expect.objectContaining({ custom_id: "voz_frases", label: "⭐ Frases" }),
            expect.objectContaining({ custom_id: "voz_guardia", label: "🛡️ Guardia" }),
            expect.objectContaining({ custom_id: "voz_mi_voz", label: "⚙️ Mi voz" }),
        ]);
        expect(botones(p).map((b) => b.custom_id)).not.toContain("voz_escuchar");
        expect(botones(p).map((b) => b.custom_id)).not.toContain("voz_escuchar_otro");
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBe(21);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    });

    test("con la conversación en directo desactivada el botón único es el gratis por turnos y lo dice", () => {
        const p = pantallaPanel(G, CONV_APAGADA);
        const ids = botones(p).map((b) => b.custom_id);
        expect(ids).toContain("voz_conversacion");
        expect(ids).not.toContain("voz_escuchar");
        expect(botones(p)).toContainEqual(expect.objectContaining({ custom_id: "voz_conversacion", label: "💬 Conversación", style: 1 }));
        expect(textos(p)[0]).toContain("gratis y por turnos");
        expect(contarLimites(p).componentes).toBe(21);
    });

    test("con la conversación en directo activada el texto lo dice y el botón es 💬 Conversación", () => {
        const p = pantallaPanel(G, SIN_CONV);
        expect(textos(p)[0]).toContain("en directo");
        expect(botones(p)).toContainEqual(expect.objectContaining({ custom_id: "voz_conversacion", label: "💬 Conversación" }));
    });

    test("con la conversación activa el botón permite colgarla", () => {
        const p = pantallaPanel(G, CONV_ACTIVA);
        expect(botones(p)).toContainEqual(expect.objectContaining({ custom_id: "voz_conversacion", label: "📞 Colgar", style: 4 }));
    });

    test("💬 Conversación comparte fila con ⭐ Frases, 🛡️ Guardia y ⚙️ Mi voz", () => {
        const filas = json(pantallaPanel(G, SIN_CONV)).components[0].components.filter((c) => c.type === 1);
        expect(filas).toHaveLength(3);
        expect(filas[2].components.map((b) => b.custom_id)).toEqual(["voz_conversacion", "voz_frases", "voz_guardia", "voz_mi_voz"]);
        expect(filas[2].components).toHaveLength(4);
    });

    test("el estado dice el canal y la hora hasta la que se queda, o que está de guardia", () => {
        const expira = Date.UTC(2026, 0, 1, 12, 30);
        const normal = pantallaPanel(G, {
            presencia: { actual: () => ({ canalNombre: "Sala", expira, guardia: null }) },
        });
        expect(textos(normal)[1]).toBe(`🔌 Estoy en **Sala** hasta <t:${Math.floor(expira / 1000)}:t>.`);
        const guardia = pantallaPanel(G, {
            presencia: { actual: () => ({ canalNombre: "Guardia", expira: null, guardia: { porUserId: "u1" } }) },
        });
        expect(textos(guardia)[1]).toBe("🛡️ Estoy de guardia en **Guardia**.");
    });

    test("el panel no enseña cuántas lecturas hay en cola", () => {
        const espia = jest.spyOn(tts, "listar");
        const payload = pantallaPanel(G);
        expect(espia).not.toHaveBeenCalled();
        expect(textos(payload).join("\n")).not.toMatch(/\d/);
        expect(espia).toHaveBeenCalledTimes(0);
    });

    test("publicar lo registra por canal y el nuevo sustituye y borra el anterior", async () => {
        const i1 = interaccion("m1");
        await publicar(i1);
        expect(i1.reply.mock.calls[0][0].flags).toBe(FLAG_V2);
        expect(registro.delCanal("c1")).toEqual({ canalId: "c1", guildId: G, mensajeId: "m1" });

        const i2 = interaccion("m2", { channelId: "c1" });
        await publicar(i2);
        expect(registro.delCanal("c1").mensajeId).toBe("m2");
        expect(i2.channel.messages.delete).toHaveBeenCalledWith("m1");

        const i3 = interaccion("m3", { channelId: "c2" });
        await publicar(i3);
        expect(
            registro
                .delServidor(G)
                .map((f) => f.mensajeId)
                .sort(),
        ).toEqual(["m2", "m3"]);
    });

    test("si borrar el anterior falla, el panel nuevo sigue registrado", async () => {
        await publicar(interaccion("m1"));
        const i2 = interaccion("m2", {
            channel: { messages: { delete: jest.fn(async () => Promise.reject(new Error("sin permisos"))) } },
        });
        await expect(publicar(i2)).resolves.toBeUndefined();
        expect(registro.delCanal("c1").mensajeId).toBe("m2");
    });

    test("el registro guarda, olvida y busca por mensaje sin tocar panel_sonidos", () => {
        db.prepare("DELETE FROM panel_sonidos").run();
        db.prepare("INSERT INTO panel_sonidos (canalId, guildId, mensajeId) VALUES ('c1', ?, 'snd-1')").run(G);
        registro.sustituir(G, "c1", "m1");
        expect(registro.porMensaje("m1").canalId).toBe("c1");
        expect(registro.porMensaje("no-existe")).toBeNull();
        expect(registro.todos()).toHaveLength(1);
        registro.olvidar("c1");
        expect(registro.delCanal("c1")).toBeNull();
        expect(db.prepare("SELECT mensajeId FROM panel_sonidos WHERE canalId = 'c1'").get()).toEqual({ mensajeId: "snd-1" });
        db.prepare("DELETE FROM panel_sonidos").run();
    });
});

describe("📋 Cola privada de /voz (#965)", () => {
    const leer = (lecturas) => ({ tts: { listar: () => lecturas } });

    test("vacía se ve en privado en V2 y sin menciones", () => {
        const p = pantallaCola(G, leer([]));
        expect(p.flags).toBe(PRIVADO);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(textos(p)[0]).toContain("📋 **Cola de lecturas**");
        expect(textos(p)[1]).toBe("No hay lecturas en cola.");
        expect(botones(p)).toEqual([]);
    });

    test("muestra autor y principio del texto, limpia menciones y markdown, y un botón por lectura", () => {
        const lecturas = [
            { id: 7, usuarioId: "u1", autor: "**Ana** <@123>", texto: "Hola *a todos* @everyone\nsegunda línea", estado: "hablando" },
            { id: 8, usuarioId: "u2", autor: "Luis", texto: "x".repeat(120), estado: "pendiente" },
        ];
        const p = pantallaCola(G, leer(lecturas));
        const cuerpo = textos(p)[1];
        expect(cuerpo).toContain("1. ");
        expect(cuerpo).toContain("Ana");
        expect(cuerpo).toContain("Hola");
        expect(cuerpo).toContain("a todos");
        expect(cuerpo).toContain(" ▶️");
        expect(cuerpo).not.toContain("<@123>");
        expect(cuerpo).not.toContain("@everyone");
        expect(cuerpo).not.toContain("\nsegunda");
        expect(cuerpo.split("\n")[1]).toContain("**Luis** — ");
        expect(cuerpo.split("\n")[1]).toContain("…");
        expect(botones(p)).toEqual([
            expect.objectContaining({ custom_id: "voz_saltar_7", label: "⏭️ Saltar 1" }),
            expect.objectContaining({ custom_id: "voz_saltar_8", label: "⏭️ Saltar 2" }),
        ]);
    });

    test("con muchísimas lecturas y textos largos no pasa los límites de Discord", () => {
        const lecturas = Array.from({ length: 80 }, (_, i) => ({
            id: 1000 + i,
            usuarioId: `u${i}`,
            autor: `Autor ${i} * `.repeat(10).slice(0, 80),
            texto: `Texto largo ${i} `.repeat(30).slice(0, 500),
            estado: i === 0 ? "hablando" : "pendiente",
        }));
        const p = pantallaCola(G, leer(lecturas));
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        const b = botones(p);
        expect(b).toHaveLength(15);
        expect(new Set(b.map((x) => x.custom_id)).size).toBe(15);
        expect(b.every((x) => x.custom_id.length <= 100)).toBe(true);
        expect(botones(p).length).toBeLessThanOrEqual(80);
        expect(
            hijos(p)
                .filter((c) => c.type === 1)
                .every((f) => f.components.length <= 5),
        ).toBe(true);
        expect(textos(p).at(-1)).toBe("Hay más lecturas esperando; vuelve a abrir 📋 Cola.");
        expect(textos(p).join("\n")).not.toContain("80 lecturas");
    });
});
