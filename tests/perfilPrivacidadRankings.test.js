// 🙈 Ocultar la economía (#997): quien la oculta no sale ante los demás en 💰 Riqueza, 🏦 Patrimonio neto ni quién más
// $TTCL tiene (en 🏆 Rankings y en /cripto), ni en «Quién gana más» con TTCL. Su puesto sale marcado como oculto y sin
// cifras en público (con cifras en privado); el premio semanal «El más rico» y el ranking del casino no cambian.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const privacidad = require("../src/systems/privacidadEconomia");
const patrimonioNeto = require("../src/systems/patrimonioNeto");
const clasificacion = require("../src/systems/clasificacionSemanal");
const guildSettings = require("../src/systems/guildSettings");
const perfilPrivado = require("../src/systems/perfilPrivado");
const { rankingGanancias } = require("../src/systems/cripto/estadisticas");
const graficos = require("../src/systems/cripto/graficos");

const grafico = jest.spyOn(graficos, "generateLineChart");
const rankings = require("../src/paneles/perfil/rankings");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilAjustes = require("../src/perfil/ajustes");
const criptoCmd = require("../src/commands/economia/cripto");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const economia = require("../src/paneles/economia");
const mercadoPanel = require("../src/paneles/cripto/mercado");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto: textoV2, selects: selectsV2 } = require("./helpers/v2");
const { metaDe } = require("../src/paneles/perfil/imagenBase");

const podioDe = (payload) => metaDe(payload)?.podio?.[0]?.filas.map((f) => f.userId) || [];

let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
const miembro = (id) => ({
    id,
    displayName: id,
    user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null },
});
const guild = (id) => ({
    id,
    name: "Servidor",
    members: { cache: new Map(), fetch: async () => null },
    iconURL: () => null,
});
function guildCon(id, ids) {
    const cache = new Map(ids.map((u) => [u, miembro(u)]));
    return {
        id,
        name: "Servidor",
        memberCount: ids.length,
        members: { cache, fetch: jest.fn(async () => cache) },
        iconURL: () => null,
    };
}
const poner = (userId, efectivo, banco = 0) => {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, banco, userId);
};
const tenerTtcl = (userId, cantidad) =>
    db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(userId, cantidad);
const operarTtcl = (userId, cantidad, monedas) =>
    db
        .prepare(
            "INSERT INTO cripto_historial (userId, tipo, cripto, cantidad, precio, monedas, timestamp, comision) VALUES (?, 'compra', 'TTCL', ?, ?, ?, ?, 0)",
        )
        .run(userId, cantidad, monedas / cantidad, monedas, Date.now());
const campoEmbed = (payload, nombre) => payload.embeds[0].data.fields.find((f) => f.name === nombre)?.value;

beforeEach(() => {
    grafico.mockReset();
    grafico.mockResolvedValue(null);
    db.pragma("foreign_keys = OFF");
    for (const tabla of [
        "banco",
        "cripto_carteras",
        "cripto_historial",
        "cripto_ttcl_precios",
        "economia_privada",
        "negocios_usuario",
        "historial",
    ]) {
        db.prepare(`DELETE FROM ${tabla}`).run();
    }
    db.pragma("foreign_keys = ON");
    db.prepare("UPDATE cripto_pool SET monedas = 1000000, ttcl = 10000 WHERE id = 1").run(); // precio 100
    patrimonioNeto.olvidar();
});

describe("rankings de dinero de /perfil", () => {
    test("💰 Riqueza: no sale ante los demás ni deja huecos; su puesto marcado, sin cifras en público y con cifras en privado", async () => {
        const g = nuevo("g-riqueza");
        const gid = guild(g);
        for (let i = 1; i <= 12; i++) poner(`r${String(i).padStart(2, "0")}`, 1000 * (13 - i));
        poner("h-rico", 200000);
        privacidad.fijar("h-rico", true);
        privacidad.fijar("r03", true);

        const ajenoPayload = await rankings.buildRankings(gid, "r12", "r12", "riqueza");
        const ajeno = textoV2(ajenoPayload);
        expect(ajeno).not.toContain("<@h-rico>");
        expect(ajeno).not.toContain("<@r03>");
        expect(podioDe(ajenoPayload)).toEqual(["r01", "r02", "r04"]);
        expect(ajeno).toContain("4. <@r05>");
        expect(ajeno).toContain("10. <@r11>");
        expect(ajeno).toContain("👤 Tu puesto: **#11** <@r12>");
        expect(ajeno).not.toContain("Quien oculta su economía no sale en el ranking.");

        const publicoPayload = await rankings.buildRankings(gid, "h-rico", "h-rico", "riqueza");
        const publico = textoV2(publicoPayload);
        expect(podioDe(publicoPayload)).toEqual(["r01", "r02", "r04"]);
        expect(publico).not.toContain("🥇 <@h-rico>");
        expect(publico).toContain("👤 Tu puesto: **#1** <@h-rico> — 🙈 oculto para los demás");
        expect(publico).not.toContain("200.000");

        const privado = textoV2(await rankings.buildRankings(gid, "h-rico", "h-rico", "riqueza", 0, true));
        expect(privado).toContain("👤 Tu puesto: **#1** <@h-rico> — 🙈 oculto para los demás — **200.000** 🪙");
        expect(privado).toContain("💵 200.000 · 🏦 0");

        privacidad.fijar("h-rico", false);
        const vuelvePayload = await rankings.buildRankings(gid, "h-rico", "h-rico", "riqueza");
        expect(podioDe(vuelvePayload)).toEqual(["h-rico", "r01", "r02"]);
        expect(textoV2(vuelvePayload)).toContain("4. <@r04>");
        const ajenoVuelve = textoV2(await rankings.buildRankings(gid, "r12", "r12", "riqueza"));
        expect(ajenoVuelve).toContain("👤 Tu puesto: **#12** <@r12>");
    });

    test("🏦 Patrimonio neto: oculta sin huecos y el cambio se nota aunque el cálculo esté en caché", async () => {
        const g = nuevo("g-patrimonio");
        const gid = guild(g);
        for (let i = 1; i <= 12; i++) poner(`p${String(i).padStart(2, "0")}`, 0, 1000 * (13 - i));
        poner("h-pat", 0, 300000);
        privacidad.fijar("h-pat", true);
        privacidad.fijar("p03", true);
        patrimonioNeto.olvidar();

        const ajenoPayload = await rankings.buildRankings(gid, "p12", "p12", "patrimonio");
        const ajeno = textoV2(ajenoPayload);
        expect(ajeno).not.toContain("<@h-pat>");
        expect(ajeno).not.toContain("<@p03>");
        expect(podioDe(ajenoPayload)).toEqual(["p01", "p02", "p04"]);
        expect(ajeno).toContain("4. <@p05>");
        expect(ajeno).toContain("10. <@p11>");
        expect(ajeno).toContain("👤 Tu puesto: **#11** <@p12>");

        const publicoPayload = await rankings.buildRankings(gid, "h-pat", "h-pat", "patrimonio");
        const publico = textoV2(publicoPayload);
        expect(podioDe(publicoPayload)).toEqual(["p01", "p02", "p04"]);
        expect(publico).not.toContain("🥇 <@h-pat>");
        expect(publico).toContain("👤 Tu puesto: **#1** <@h-pat> — 🙈 oculto para los demás");
        expect(publico).not.toContain("300.000");

        const privado = textoV2(await rankings.buildRankings(gid, "h-pat", "h-pat", "patrimonio", 0, true));
        expect(privado).toContain("👤 Tu puesto: **#1** <@h-pat> — 🙈 oculto para los demás — **300.000** 🪙");
        expect(privado).toContain("💵 0 · 🏦 300.000");

        privacidad.fijar("h-pat", false);
        const vuelvePayload = await rankings.buildRankings(gid, "h-pat", "h-pat", "patrimonio");
        expect(podioDe(vuelvePayload)).toEqual(["h-pat", "p01", "p02"]);
    });

    test("💎 TTCL: oculta sin huecos, su puesto marcado y vuelve al enseñarla", async () => {
        const g = nuevo("g-ttcl");
        const gid = guild(g);
        for (let i = 1; i <= 12; i++) tenerTtcl(`t${String(i).padStart(2, "0")}`, 100 * (13 - i));
        tenerTtcl("h-ttcl", 5000);
        privacidad.fijar("h-ttcl", true);
        privacidad.fijar("t03", true);

        const ajenoPayload = await rankings.buildRankings(gid, "t12", "t12", "ttcl");
        const ajeno = textoV2(ajenoPayload);
        expect(ajeno).not.toContain("<@h-ttcl>");
        expect(ajeno).not.toContain("<@t03>");
        expect(podioDe(ajenoPayload)).toEqual(["t01", "t02", "t04"]);
        expect(ajeno).toContain("4. <@t05>");
        expect(ajeno).toContain("10. <@t11>");
        expect(ajeno).toContain("👤 Tu puesto: **#11** <@t12>");

        const publicoPayload = await rankings.buildRankings(gid, "h-ttcl", "h-ttcl", "ttcl");
        const publico = textoV2(publicoPayload);
        expect(podioDe(publicoPayload)).toEqual(["t01", "t02", "t04"]);
        expect(publico).not.toContain("1. <@h-ttcl>");
        expect(publico).toContain("👤 Tu puesto: **#1** <@h-ttcl> — 🙈 oculto para los demás");
        expect(publico).not.toContain("5000.00");

        const privado = textoV2(await rankings.buildRankings(gid, "h-ttcl", "h-ttcl", "ttcl", 0, true));
        expect(privado).toContain("👤 Tu puesto: **#1** <@h-ttcl> — 🙈 oculto para los demás — **5000.00** TTCL");

        privacidad.fijar("h-ttcl", false);
        const vuelvePayload = await rankings.buildRankings(gid, "h-ttcl", "h-ttcl", "ttcl");
        expect(podioDe(vuelvePayload)).toEqual(["h-ttcl", "t01", "t02"]);
        expect(textoV2(vuelvePayload)).toContain("4. <@t04>");
    });

    test("si todos los que hay en el ranking ocultan su economía, la lista vacía se explica y su puesto sigue saliendo", async () => {
        const g = nuevo("g-todos-ocultos");
        const gid = guild(g);
        poner("solo-oculto", 5000, 7000);
        tenerTtcl("solo-oculto", 25);
        privacidad.fijar("solo-oculto", true);
        patrimonioNeto.olvidar();

        for (const tipo of ["riqueza", "patrimonio", "ttcl"]) {
            const otro = textoV2(await rankings.buildRankings(gid, "mira", "mira", tipo));
            expect(otro).toContain("Nadie muestra su economía todavía.");
            expect(otro).not.toContain("<@solo-oculto>");
            const propio = textoV2(await rankings.buildRankings(gid, "solo-oculto", "solo-oculto", tipo));
            expect(propio).toContain("Nadie muestra su economía todavía.");
            expect(propio).toContain("👤 Tu puesto: **#1** <@solo-oculto> — 🙈 oculto para los demás");
        }
    });

    test("quien ya tenía la economía oculta antes del cambio no sale de los rankings de dinero", async () => {
        const g = nuevo("g-antes");
        const gid = guild(g);
        poner("viejo-oculto", 30000);
        poner("visible", 1000);
        db.prepare("INSERT INTO economia_privada (userId) VALUES ('viejo-oculto')").run();

        const payload = await rankings.buildRankings(gid, "visible", "visible", "riqueza");
        expect(podioDe(payload)).toEqual(["visible"]);
        expect(JSON.stringify(payload)).not.toContain("viejo-oculto");
    });
});

describe("/cripto: quién tiene más y quién gana más", () => {
    test("👥 Quién tiene más oculta sin huecos; su puesto marcado, sin cifras en público y con cifras en privado", async () => {
        const g = nuevo("g-cripto");
        for (let i = 1; i <= 7; i++) tenerTtcl(`c${i}`, 100 * (8 - i));
        tenerTtcl("h-ttcl", 900);
        privacidad.fijar("h-ttcl", true);

        const publico = await mercadoPanel.pantallaMercado(g, 7, null, null, "h-ttcl", false);
        const topPub = campoEmbed(publico, "👥 Quién tiene más");
        expect(topPub).toContain("1. <@c1> · 700.00 TTCL");
        expect(topPub).toContain("5. <@c5> · 300.00 TTCL");
        expect(topPub).not.toContain("1. <@h-ttcl>");
        expect(topPub).toContain("👤 Tu puesto: **#1** <@h-ttcl> — 🙈 oculto para los demás");
        expect(topPub).not.toContain("900.00");

        const privado = await mercadoPanel.pantallaMercado(g, 7, null, null, "h-ttcl", true);
        const topPriv = campoEmbed(privado, "👥 Quién tiene más");
        expect(topPriv).toContain("👤 Tu puesto: **#1** <@h-ttcl> — 🙈 oculto para los demás — **900.00** TTCL");

        // Otra persona no lo ve y los puestos no tienen huecos.
        const ajeno = campoEmbed(await mercadoPanel.pantallaMercado(g, 7, null, null, "c7", false), "👥 Quién tiene más");
        expect(ajeno).not.toContain("<@h-ttcl>");
        expect(ajeno).toContain("1. <@c1> · 700.00 TTCL");
        expect(ajeno).toContain("5. <@c5> · 300.00 TTCL");

        privacidad.fijar("h-ttcl", false);
        const vuelve = campoEmbed(await mercadoPanel.pantallaMercado(g, 7, null, null, "h-ttcl", false), "👥 Quién tiene más");
        expect(vuelve).toContain("1. <@h-ttcl> · 900.00 TTCL");
    });

    test("🏆 Quién gana más con TTCL también deja fuera a quien oculta su economía", async () => {
        const g = nuevo("g-ganancias");
        tenerTtcl("h-gana", 100);
        operarTtcl("h-gana", 100, 5000); // coste 50, precio 100: gana 5.000
        tenerTtcl("visible-gana", 10);
        operarTtcl("visible-gana", 10, 1000);
        privacidad.fijar("h-gana", true);

        expect(rankingGanancias(5).map((r) => r.userId)).toEqual(["visible-gana"]);
        const campo = campoEmbed(await mercadoPanel.pantallaMercado(g, 7), "🏆 Quién gana más");
        expect(campo).toContain("<@visible-gana>");
        expect(campo).not.toContain("<@h-gana>");
    });

    test("si todos los que tienen TTCL lo ocultan, la lista vacía se explica y su puesto sigue saliendo", async () => {
        const g = nuevo("g-cripto-oculto");
        tenerTtcl("solo-ttcl", 20);
        privacidad.fijar("solo-ttcl", true);

        const p = await mercadoPanel.pantallaMercado(g, 7, null, null, "solo-ttcl", false);
        const top = campoEmbed(p, "👥 Quién tiene más");
        expect(top).toContain("Nadie con la economía visible todavía.");
        expect(top).toContain("👤 Tu puesto: **#1** <@solo-ttcl> — 🙈 oculto para los demás");
        expect(top).not.toContain("20.00");
        const ajeno = campoEmbed(await mercadoPanel.pantallaMercado(g, 7), "👥 Quién tiene más");
        expect(ajeno).toBe("Nadie con la economía visible todavía.");
    });

    test("/cripto sabe si el mensaje es privado por sus flags o por venir de /perfil privado:sí", async () => {
        const g = nuevo("g-cripto-priv");
        tenerTtcl("oculto", 55);
        privacidad.fijar("oculto", true);
        const guildObj = guildCon(g, ["oculto"]);
        const mensaje = (extra = {}) => ({ id: nuevo("msg-cripto"), interaction: { user: { id: "oculto" } }, ...extra });
        const interaccion = (customId, msg) => ({
            customId,
            guild: guildObj,
            guildId: g,
            user: { id: "oculto", username: "oculto", tag: "oculto" },
            message: msg,
            update: jest.fn(async () => {}),
            reply: jest.fn(async () => {}),
            deferReply: jest.fn(async () => {}),
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
        });

        // Un mensaje público no lleva cifras; uno efímero o abierto desde un perfil privado sí.
        const pub = interaccion("cripto_tab_mercado", mensaje({ flags: FLAG_V2 }));
        await criptoCmd.handleInteraction(null, pub);
        const topPub = campoEmbed(pub.update.mock.calls[0][0], "👥 Quién tiene más");
        expect(topPub).toContain("👤 Tu puesto: **#1** <@oculto> — 🙈 oculto para los demás");
        expect(topPub).not.toContain("55.00");

        const efi = interaccion("cripto_rango_7", mensaje({ flags: MessageFlags.Ephemeral }));
        await criptoCmd.handleInteraction(null, efi);
        const topEfi = campoEmbed(efi.update.mock.calls[0][0], "👥 Quién tiene más");
        expect(topEfi).toContain("👤 Tu puesto: **#1** <@oculto> — 🙈 oculto para los demás — **55.00** TTCL");

        const idMarcado = nuevo("msg-marcado");
        perfilPrivado.marcar(idMarcado);
        const marcado = interaccion("cripto_tab_mercado", mensaje({ id: idMarcado, flags: FLAG_V2 }));
        await criptoCmd.handleInteraction(null, marcado);
        const topMarcado = campoEmbed(marcado.update.mock.calls[0][0], "👥 Quién tiene más");
        expect(topMarcado).toContain("**55.00** TTCL");

        // El comando /cripto abre en público: su puesto sale sin cifras.
        const run = interaccion("cripto", undefined);
        await criptoCmd.run(null, run);
        const topRun = campoEmbed(run.editReply.mock.calls[0][0], "👥 Quién tiene más");
        expect(topRun).toContain("👤 Tu puesto: **#1** <@oculto> — 🙈 oculto para los demás");
        expect(topRun).not.toContain("55.00");
    });
});

describe("texto del ajuste y /perfil privado", () => {
    test("Mis ajustes y el botón de 💰 Economía avisan de que saca de los rankings y pulsarlo dos veces seguidas vuelve a enseñarla", async () => {
        const g = nuevo("g-ajustes");
        const guildObj = guildCon(g, ["u", "otro"]);
        poner("u", 5000);
        poner("otro", 1000);
        dinero.asegurarCuenta("u");

        const sel = selectsV2(buildAjustes(g, "u", null, { seccion: "avisos" })).find((s) => s.custom_id === "perfil_ajustesel_u_u");
        expect(sel.options.find((o) => o.value === "economia").description).toContain("rankings de dinero");
        const eco = await economia.buildEconomia({ viewerId: "u", nombre: "u", guildId: g, seccion: "seguridad" });
        expect(JSON.stringify(eco.components)).toContain("Ocultar mi economía y rankings");

        const alternar = async () => {
            const i = {
                customId: "perfil_ajustesel_u_u",
                guild: guildObj,
                guildId: g,
                user: { id: "u", username: "u", tag: "u" },
                member: { id: "u", roles: { cache: new Map() } },
                message: { id: nuevo("msg-ajustes"), flags: FLAG_V2 | MessageFlags.Ephemeral, interaction: { user: { id: "u" } } },
                values: ["economia"],
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => {}),
                update: jest.fn(async () => {}),
                reply: jest.fn(async () => {}),
            };
            await perfilAjustes.handleSelect(null, i);
            return textoV2(i.editReply.mock.calls.at(-1)[0]);
        };

        const oculto = await alternar();
        expect(privacidad.oculta("u")).toBe(true);
        expect(oculto).toContain("Tu economía queda oculta en tu perfil, en Economía y en los rankings de dinero.");
        const listaOculta = textoV2(await rankings.buildRankings(guildObj, "u", "u", "riqueza"));
        expect(listaOculta).not.toContain("🥇 <@u>");
        expect(listaOculta).toContain("👤 Tu puesto: **#1** <@u> — 🙈 oculto para los demás");
        const ecoOculta = await economia.buildEconomia({ viewerId: "u", nombre: "u", guildId: g, seccion: "seguridad" });
        expect(JSON.stringify(ecoOculta.components)).toContain("Enseñar mi economía y rankings");

        const visible = await alternar();
        expect(privacidad.oculta("u")).toBe(false);
        expect(visible).toContain("Tu economía vuelve a verse en tu perfil, en Economía y en los rankings de dinero.");
        const visiblePayload = await rankings.buildRankings(guildObj, "u", "u", "riqueza");
        expect(podioDe(visiblePayload)).toEqual(["u", "otro"]);
    });

    test("/perfil distingue el mensaje público del privado o abierto desde /perfil privado:sí", async () => {
        const g = nuevo("g-perfil-priv");
        const H = "oculto";
        poner(H, 12345);
        privacidad.fijar(H, true);
        const guildObj = guildCon(g, [H]);
        const interaccion = (msg) => ({
            customId: `perfil_ranksel_${H}_${H}`,
            values: ["riqueza"],
            guild: guildObj,
            guildId: g,
            user: { id: H, username: H, tag: H },
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
            update: jest.fn(async () => {}),
            reply: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
        });

        const publico = interaccion({ id: nuevo("msg-perfil"), flags: FLAG_V2, components: [] });
        await perfilCmd.handleSelect(null, publico);
        const textoPub = textoV2(publico.editReply.mock.calls.at(-1)[0]);
        expect(textoPub).toContain("👤 Tu puesto: **#1** <@oculto> — 🙈 oculto para los demás");
        expect(textoPub).not.toContain("12.345");

        const privado = interaccion({ id: nuevo("msg-perfil"), flags: FLAG_V2 | MessageFlags.Ephemeral, components: [] });
        await perfilCmd.handleSelect(null, privado);
        const textoPriv = textoV2(privado.editReply.mock.calls.at(-1)[0]);
        expect(textoPriv).toContain("👤 Tu puesto: **#1** <@oculto> — 🙈 oculto para los demás — **12.345** 🪙");

        const idMarcado = nuevo("msg-perfil-marcado");
        perfilPrivado.marcar(idMarcado);
        const marcado = interaccion({ id: idMarcado, flags: FLAG_V2, components: [] });
        await perfilCmd.handleSelect(null, marcado);
        expect(textoV2(marcado.editReply.mock.calls.at(-1)[0])).toContain("**12.345** 🪙");
    });
});

describe("el premio semanal «El más rico» no cambia", () => {
    test("se reparte igual aunque el más rico oculte su economía", async () => {
        const g = nuevo("g-premio");
        const semana = { lunes: "2026-10-05", domingo: "2026-10-11" };
        poner("oculto-rico", 0, 900000);
        poner("visible", 0, 100);
        privacidad.fijar("oculto-rico", true);

        expect(dinero.masRicos(1)[0].userId).toBe("oculto-rico");
        expect(dinero.masRicos(1, null, { incluirOcultos: false })[0].userId).toBe("visible");
        expect(clasificacion.ganadores(g, semana).rico).toEqual({ userId: "oculto-rico", total: 900000 });

        const canal = { isTextBased: () => true, send: jest.fn(async () => {}) };
        guildSettings.setSetting(g, "clasificacion.canal", "c1");
        const guildObj = {
            id: g,
            name: "Servidor",
            members: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map([["c1", canal]]), fetch: async () => null },
        };
        const r = await clasificacion.publicar(guildObj, { semana });
        expect(r.ok).toBe(true);
        expect(db.prepare("SELECT cantidad FROM historial WHERE userId = ? AND tipo = 'premio'").get("oculto-rico")?.cantidad).toBe(500);
        expect(canal.send.mock.calls[0][0].content).toContain("<@oculto-rico>");
    });
});
