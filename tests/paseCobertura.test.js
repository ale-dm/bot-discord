// /pase: el panel del pase de batalla (solo lo ves tú). Usa la BD en memoria de verdad: el XP y las recompensas se
// guardan igual que en producción, y la temporada se calcula con la fecha actual (así que los textos se comparan
// con pase.temporadaDe(), no con un número fijo).
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const pase = require("../src/systems/pase/pase");
const paseCmd = require("../src/perfil/pase");
const v2 = require("./helpers/v2");

const G = "g-pase";
const { FLAG_V2 } = require("../src/paneles/v2");

beforeEach(() => {
    db.prepare("DELETE FROM pase_progreso").run();
    db.prepare("DELETE FROM pase_caps").run();
    db.prepare("DELETE FROM pase_misiones").run();
    db.prepare("DELETE FROM pase_recompensas").run();
});

function fijarXp(userId, xp, guildId = G) {
    const { numero } = pase.temporadaDe();
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(guildId, numero, userId, xp);
}

function interaccion(customId, userId = "ana") {
    return {
        customId,
        guildId: G,
        user: { id: userId, username: userId },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

const numeroTemporada = () => pase.temporadaDe().numero + 1;

describe("definición y botones del pase", () => {
    test("los botones cuelgan de src/perfil/pase con el prefijo pase_ y la clave ACL pase, sin comando /pase", () => {
        expect(paseCmd.componentHandlers).toEqual([expect.objectContaining({ prefixes: ["pase_"], method: "handleButton", acl: "pase" })]);
        expect(require("fs").existsSync(require("path").join(__dirname, "../src/commands/progresion/pase.js"))).toBe(false);
    });

    test("pase_vista_resumen sale en V2 con el resumen de la temporada actual", async () => {
        fijarXp("ana", 300);
        const i = interaccion("pase_vista_resumen");
        await paseCmd.handleButton({}, i);
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.embeds).toEqual([]);
        expect(v2.titulo(payload)).toBe(`🛡️ Pase de batalla · temporada ${numeroTemporada()}`);
        expect(v2.texto(payload)).toMatch(/\*\*Nivel 2\*\* de 20/);
        expect(v2.texto(payload)).toContain("### 🎁 Cobrado\n-# Nada todavía.");
        expect(v2.texto(payload)).not.toContain("Por reclamar");
    });

    test("un usuario sin XP ve el nivel 1 y nada cobrado", async () => {
        const i = interaccion("pase_vista_resumen", "nuevo");
        await paseCmd.handleButton({}, i);
        const payload = i.update.mock.calls[0][0];
        expect(v2.texto(payload)).toMatch(/\*\*Nivel 1\*\* de 20/);
        expect(v2.texto(payload)).toContain("### 🎁 Cobrado\n-# Nada todavía.");
    });
});

describe("🎁 Cobro automático y botón antiguo", () => {
    test("al sumar XP se cobra solo el nivel alcanzado, al efectivo y con tipo «pase»", () => {
        const antes = dinero.efectivo("auto-ana");
        pase.registrar(G, "auto-ana", "tienda", 1); // 8 XP: nivel 1
        expect(dinero.efectivo("auto-ana")).toBe(antes + pase.RECOMPENSA[0]);
        const mov = db.prepare("SELECT cantidad, tipo FROM historial WHERE userId = 'auto-ana' ORDER BY id DESC LIMIT 1").get();
        expect(mov).toEqual({ cantidad: pase.RECOMPENSA[0], tipo: "pase" });
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE userId = 'auto-ana' AND nivel = 1").get().n).toBe(1);
    });

    test("un nivel con objeto lo entrega solo al inventario", () => {
        const id = Number(
            db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES ('Escudo-auto', 'x', 'coleccionable')").run().lastInsertRowid,
        );
        guildSettings.setSetting(G, "pase.objetos", JSON.stringify({ 1: id }));
        pase.registrar(G, "auto-objeto", "tienda", 1);
        expect(db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get("auto-objeto", id).n).toBe(1);
    });

    // Antes "pase" no estaba en TIPOS (systems/dinero.js) y el cobro quedaba como "otro" (📦 Otros).
    test("el botón antiguo no paga los niveles pendientes de antes y dice que se cobran solos", async () => {
        fijarXp("ana", 1000); // nivel 4 con niveles 1 a 4 sin cobrar (datos de antes del cambio)
        const antes = dinero.efectivo("ana");
        const i = interaccion("pase_reclamar");
        await paseCmd.handleButton({}, i);
        expect(dinero.efectivo("ana")).toBe(antes);
        expect(v2.texto(i.update.mock.calls[0][0])).toContain("se cobran solas");
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE userId = 'ana'").get().n).toBe(0);
        const otra = interaccion("pase_reclamar");
        await paseCmd.handleButton({}, otra);
        expect(dinero.efectivo("ana")).toBe(antes);
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE userId = 'ana'").get().n).toBe(0);
    });

    test("el panel nuevo no trae botón de reclamar y enseña lo cobrado", async () => {
        pase.registrar(G, "auto-panel", "tienda", 1);
        const i = interaccion("pase_vista_resumen", "auto-panel");
        await paseCmd.handleButton({}, i);
        const payload = i.update.mock.calls[0][0];
        expect(v2.ids(payload)).not.toContain("pase_reclamar");
        expect(v2.texto(payload)).toContain(`### 🎁 Cobrado\n-# **1** nivel · **${pase.RECOMPENSA[0]}** 🪙`);
    });
});

describe("vistas del pase", () => {
    test("pase_vista_niveles muestra los 20 niveles en dos columnas", async () => {
        const i = interaccion("pase_vista_niveles");
        await paseCmd.handleButton({}, i);
        const payload = i.update.mock.calls[0][0];
        expect(v2.titulo(payload)).toBe(`📜 Niveles · temporada ${numeroTemporada()}`);
        const t = v2.texto(payload);
        expect(t).toContain("### Niveles 1–10\n-# 🎁 Nivel 1 · 80 🪙");
        expect(t).toContain("### Niveles 11–20\n-# 🔒 Nivel 11");
        expect(t).toContain("Nivel 20");
    });

    test("en la vista de niveles, un nivel cobrado se marca con ✅ y uno sin alcanzar con 🔒", async () => {
        pase.registrar(G, "ana", "tienda", 1);
        const i = interaccion("pase_vista_niveles");
        await paseCmd.handleButton({}, i);
        const t = v2.texto(i.update.mock.calls[0][0]);
        expect(t).toContain("✅ Nivel 1");
        expect(t).toContain("🔒 Nivel 11");
    });

    test("pase_vista_misiones muestra las misiones de hoy con su progreso", async () => {
        const i = interaccion("pase_vista_misiones");
        await paseCmd.handleButton({}, i);
        const payload = i.update.mock.calls[0][0];
        expect(v2.titulo(payload)).toBe("🧩 Misiones de hoy");
        expect(v2.texto(payload)).toContain("Son 3 al día");
        expect((v2.texto(payload).match(/0\/\d+/g) || []).length).toBe(3);
    });

    test("pase_vista_top ordena por XP y, sin nadie con XP, lo dice", async () => {
        const vacio = interaccion("pase_vista_top");
        await paseCmd.handleButton({}, vacio);
        expect(v2.texto(vacio.update.mock.calls[0][0])).toContain("Todavía nadie tiene XP de pase.");

        fijarXp("bajo", 100);
        fijarXp("alto", 900);
        const i = interaccion("pase_vista_top");
        await paseCmd.handleButton({}, i);
        const desc = v2.texto(i.update.mock.calls[0][0]);
        expect(desc.indexOf("<@alto>")).toBeLessThan(desc.indexOf("<@bajo>"));
        expect(desc).toMatch(/1\. <@alto> · nivel \*\*3\*\*/);
    });

    test("pase_vista_resumen vuelve al resumen", async () => {
        const i = interaccion("pase_vista_resumen");
        await paseCmd.handleButton({}, i);
        expect(v2.titulo(i.update.mock.calls[0][0])).toBe(`🛡️ Pase de batalla · temporada ${numeroTemporada()}`);
    });

    test("un id de botón que no existe avisa en privado y no edita el mensaje", async () => {
        const i = interaccion("pase_vista_raro");
        await paseCmd.handleButton({}, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply.mock.calls[0][0].content).toMatch(/ya no existe/);
    });
});
