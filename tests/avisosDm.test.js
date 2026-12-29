// #431: /avisos. Cada DM del bot pasa por avisosDm: con el tipo apagado (o "no molestar") no sale ni falla, y se anota en el
// log; encendido, sale igual que antes. Las alertas de administración se mandan con sendDm y no se pueden apagar.
const fs = require("fs");
const path = require("path");
const db = require("../src/core/db");
const avisosDm = require("../src/systems/avisosDm");
const avisosBotones = require("../src/perfil/avisos");
const { buildAvisos } = require("../src/paneles/avisos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids: idsV2, selects: selectsV2, filas: filasV2 } = require("./helpers/v2");
const rachas = require("../src/systems/xp/rachas");
const rachasEnvios = require("../src/discord/envios/rachas");

const U = "u-avisos";
const clienteCon = (send) => ({ users: { fetch: jest.fn(async () => ({ send })) } });

beforeEach(() => db.prepare("DELETE FROM preferencias_dm").run());

describe("preferencias", () => {
    test("sin preferencias guardadas todo está encendido", () => {
        for (const t of avisosDm.TIPOS) expect(avisosDm.activo(U, t.id)).toBe(true);
        expect(avisosDm.noMolestar(U)).toBe(false);
    });

    test("apagar un tipo no toca a los demás ni a otras personas, y se puede volver a encender", () => {
        avisosDm.fijar(U, "wrapped", false);
        expect(avisosDm.activo(U, "wrapped")).toBe(false);
        expect(avisosDm.activo(U, "robo")).toBe(true);
        expect(avisosDm.activo("otra", "wrapped")).toBe(true);
        avisosDm.fijar(U, "wrapped", true);
        expect(avisosDm.activo(U, "wrapped")).toBe(true);
    });

    test("no molestar apaga todos los tipos y conserva los interruptores individuales", () => {
        avisosDm.fijar(U, "robo", false);
        avisosDm.fijarNoMolestar(U, true);
        expect(avisosDm.activo(U, "wrapped")).toBe(false);
        const e = avisosDm.estado(U);
        expect(e.noMolestar).toBe(true);
        expect(e.tipos.find((t) => t.id === "wrapped").activo).toBe(true);
        expect(e.tipos.find((t) => t.id === "robo").activo).toBe(false);
        avisosDm.fijarNoMolestar(U, false);
        expect(avisosDm.activo(U, "wrapped")).toBe(true);
        expect(avisosDm.activo(U, "robo")).toBe(false);
    });

    test("un tipo desconocido es un error del código, no se acepta en silencio", () => {
        expect(() => avisosDm.fijar(U, "inventado", false)).toThrow(/desconocido/);
        expect(() => avisosDm.activo(U, "inventado")).toThrow(/desconocido/);
    });
});

describe("enviarAviso", () => {
    test("encendido, el DM sale", async () => {
        const send = jest.fn(async () => {});
        await expect(avisosDm.enviarAviso(clienteCon(send), U, "wrapped", { content: "hola" })).resolves.toBe(true);
        expect(send).toHaveBeenCalledWith({ content: "hola" });
    });

    test("apagado, no se manda nada, ni se pide el usuario a Discord, y no lanza", async () => {
        avisosDm.fijar(U, "wrapped", false);
        const send = jest.fn(async () => {});
        const client = clienteCon(send);
        await expect(avisosDm.enviarAviso(client, U, "wrapped", { content: "hola" })).resolves.toBe(false);
        expect(send).not.toHaveBeenCalled();
        expect(client.users.fetch).not.toHaveBeenCalled();
    });

    test("con no molestar no sale ningún tipo", async () => {
        avisosDm.fijarNoMolestar(U, true);
        const send = jest.fn(async () => {});
        for (const t of avisosDm.TIPOS) await avisosDm.enviarAviso(clienteCon(send), U, t.id, "x");
        expect(send).not.toHaveBeenCalled();
    });

    test("con un User ya cargado lo usa, y los DM cerrados devuelven false sin lanzar", async () => {
        const send = jest.fn(async () => {
            throw Object.assign(new Error("cerrados"), { code: 50007 });
        });
        await expect(avisosDm.enviarAviso({}, U, "robo", "x", { usuario: { send } })).resolves.toBe(false);
        expect(send).toHaveBeenCalledTimes(1);
    });

    test("sendDm (alertas de administración) no mira las preferencias", async () => {
        avisosDm.fijarNoMolestar(U, true);
        const send = jest.fn(async () => {});
        await expect(avisosDm.sendDm(clienteCon(send), U, { content: "alerta" })).resolves.toBe(true);
        expect(send).toHaveBeenCalledTimes(1);
    });
});

describe("los envíos del bot respetan la preferencia", () => {
    test("el aviso de racha en peligro no llega a quien lo ha apagado, y sí a quien no", async () => {
        const g = "g-avisos-racha";
        db.prepare("DELETE FROM xp_users WHERE guildId = ?").run(g);
        const ayer = rachas.madridDateStr(new Date(Date.now() - 24 * 3600 * 1000));
        for (const id of ["apagado", "encendido"]) {
            db.prepare("INSERT INTO xp_users (guildId, userId, streak_dias, streak_last_day) VALUES (?, ?, 5, ?)").run(g, id, ayer);
        }
        avisosDm.fijar("apagado", "racha_peligro", false);
        const enviados = [];
        const client = {
            guilds: { cache: new Map([[g, { id: g, name: "Servidor" }]]) },
            users: { fetch: jest.fn(async (id) => ({ send: async () => enviados.push(id) })) },
        };
        await rachasEnvios.runStreakWarningJob(client);
        expect(enviados).toEqual(["encendido"]);
    });
});

describe("todos los tipos están registrados y se usan", () => {
    function fuentes(dir) {
        return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) return fuentes(p);
            return e.name.endsWith(".js") ? [fs.readFileSync(p, "utf8")] : [];
        });
    }
    const codigo = fuentes(path.join(__dirname, "../src")).join("\n");
    const usados = new Set([...codigo.matchAll(/(?:enviarAviso|silenciado)\(\s*[^"')]*?"([a-z_]+)"/g)].map((m) => m[1]));

    test("cada tipo que se manda está en TIPOS y cada tipo de TIPOS se manda en algún sitio", () => {
        const registrados = avisosDm.TIPOS.map((t) => t.id);
        expect([...usados].filter((u) => !registrados.includes(u))).toEqual([]);
        expect(registrados.filter((r) => !usados.has(r))).toEqual([]);
    });
});

describe("el panel de avisos dentro de ⚙️ Mis ajustes", () => {
    const interaccion = (customId) => ({ customId, user: { id: U }, update: jest.fn(async () => {}), reply: jest.fn(async () => {}) });

    test("muestra los avisos en un desplegable V2 y no molestar, sin pasarse de límites", () => {
        avisosDm.fijar(U, "robo", false);
        const p = buildAvisos(U);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(idsV2(p)).toEqual(["avisos_sel", "avisos_sel_2", "avisos_nm", `perfil_ajustes_${U}_${U}`, `perfil_avisosinfo_${U}_${U}`]);
        const selects = selectsV2(p);
        expect(selects[0].options).toHaveLength(25);
        expect([...selects[0].options, ...selects[1].options].map((o) => o.value)).toEqual(avisosDm.TIPOS.map((t) => t.id));
        expect(filasV2(p).every((f) => f.components.length <= 5)).toBe(true);
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
        expect(texto(p)).toContain("⚪ 🥷 **Robos**");
        expect(texto(p)).toContain("🟢 🎞️ **Wrapped mensual**");
    });

    test("elegir un aviso en el desplegable lo cambia y repinta", async () => {
        const i = {
            customId: "avisos_sel",
            values: ["wrapped"],
            user: { id: U },
            update: jest.fn(async () => {}),
            reply: jest.fn(async () => {}),
        };
        await avisosBotones.handleSelect({}, i);
        expect(avisosDm.activo(U, "wrapped")).toBe(false);
        await avisosBotones.handleSelect({}, i);
        expect(avisosDm.activo(U, "wrapped")).toBe(true);
        expect(i.update).toHaveBeenCalledTimes(2);
        expect(i.update.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);
    });

    test("los botones publicados avisos_t_ siguen funcionando y avisan del que ya no existe", async () => {
        const i = interaccion("avisos_t_wrapped");
        await avisosBotones.handleButton({}, i);
        expect(avisosDm.activo(U, "wrapped")).toBe(false);
        expect(i.update).toHaveBeenCalledTimes(1);
        await avisosBotones.handleButton({}, interaccion("avisos_t_wrapped"));
        expect(avisosDm.activo(U, "wrapped")).toBe(true);

        const malo = interaccion("avisos_t_inventado");
        await avisosBotones.handleButton({}, malo);
        expect(malo.reply).toHaveBeenCalledTimes(1);
        expect(malo.update).not.toHaveBeenCalled();
        expect(db.prepare("SELECT COUNT(*) AS n FROM preferencias_dm WHERE tipo = 'inventado'").get().n).toBe(0);
    });

    test("un mensaje antiguo en embed se convierte a V2 al pulsar", async () => {
        const i = {
            customId: "avisos_nm",
            user: { id: U },
            message: { id: "viejo-avisos", embeds: [{ data: { title: "Viejo" } }] },
            reply: jest.fn(async () => {}),
            update: jest.fn(async () => {}),
        };
        await avisosBotones.handleButton({}, i);
        expect(avisosDm.noMolestar(U)).toBe(true);
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
    });

    test("no molestar se activa y se quita, y el panel lo dice", async () => {
        await avisosBotones.handleButton({}, interaccion("avisos_nm"));
        expect(avisosDm.noMolestar(U)).toBe(true);
        expect(texto(buildAvisos(U))).toContain("No molestar está activado");
        await avisosBotones.handleButton({}, interaccion("avisos_nm"));
        expect(avisosDm.noMolestar(U)).toBe(false);
        expect(texto(buildAvisos(U))).not.toContain("No molestar está activado");
    });

    test("el perfil abre los avisos en privado y conserva la clave ACL de /avisos", async () => {
        process.env.DB_PATH = ":memory:";
        const { createComponentRouter } = require("../src/core/componentRouter");
        const router = createComponentRouter();
        router.register(avisosBotones, "avisos");
        const tipo = (t, customId) => {
            const is = (x) => () => x === t;
            return {
                customId,
                isButton: is("button"),
                isStringSelectMenu: is("stringSelect"),
                isUserSelectMenu: is("userSelect"),
                isRoleSelectMenu: is("roleSelect"),
                isChannelSelectMenu: is("channelSelect"),
                isModalSubmit: is("modal"),
            };
        };
        const ruta = router.match(tipo("stringSelect", "avisos_sel"));
        expect(ruta).toMatchObject({ mod: avisosBotones, method: "handleSelect", acl: "avisos" });
        expect(router.match(tipo("button", "avisos_nm"))).toMatchObject({ mod: avisosBotones, acl: "avisos" });
    });
});
