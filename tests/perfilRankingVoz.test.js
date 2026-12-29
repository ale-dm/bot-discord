// /perfil → 🏆 Rankings → 🎙️ Voz (#695/#686/#1259): horas del mes (xp_voz_diaria) y totales (xp_users.voz_segundos),
// en dos bloques con su título y el puesto de quien mira al final de cada uno si no está en el top. BD en memoria.
const db = require("../src/core/db");
const rankings = require("../src/paneles/perfil/rankings");
const xp = require("../src/systems/xpSystem");
const { texto: textoV2, titulo: tituloV2 } = require("./helpers/v2");
const { metaDe } = require("../src/paneles/perfil/imagenBase");

let n = 0;
const nuevoGuild = () => `pr-voz-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const vista = async (g, viewer) => {
    const payload = await rankings.buildRankings(guild(g), viewer, viewer, "voz");
    return Object.assign(payload, { description: textoV2(payload), title: tituloV2(payload) });
};
const bloques = (payload) =>
    Object.fromEntries(
        textoV2(payload)
            .split(/^### /m)
            .slice(1)
            .map((parte) => {
                const [titulo, ...resto] = parte.split("\n");
                return [titulo, resto.join("\n")];
            }),
    );

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
});
afterEach(() => {
    jest.useRealTimers();
});

test("🎙️ Voz está en el menú de rankings y muestra el top del mes y de siempre", async () => {
    const g = nuevoGuild();
    expect(Object.keys(rankings.RANKINGS)).toContain("voz");
    const insertar = db.prepare("INSERT INTO xp_users (guildId, userId, voz_segundos) VALUES (?, ?, ?)");
    const mes = db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)");
    for (let i = 1; i <= 11; i++) {
        const id = `pr-v${String(i).padStart(2, "0")}`;
        insertar.run(g, id, (12 - i) * 3600);
        mes.run(g, id, (12 - i) * 1800);
    }
    insertar.run(g, "pr-v12", 0);

    const data = await vista(g, "pr-v01");
    expect(data.title).toBe("🎙️ Horas en voz");
    const b = bloques(data);
    const mesKey = Object.keys(b).find((k) => k.startsWith("📅 Este mes"));
    expect(mesKey).toBe("📅 Este mes (desde el 05/12)");
    expect(b[mesKey]).toContain("4. <@pr-v04> — **4 h**");
    expect(b[mesKey]).toContain("10. <@pr-v10> — **1 h**");
    expect(b[mesKey]).not.toContain("pr-v12");
    expect(b["⏱️ De siempre"]).toContain("4. <@pr-v04> — **8 h**");
    expect(b["⏱️ De siempre"]).toContain("10. <@pr-v10> — **2 h**");
    const podio = metaDe(data).podio;
    expect(podio.map((p) => p.titulo)).toEqual(["VOZ · ESTE MES (DESDE EL 05/12)", "VOZ · DE SIEMPRE"]);
    expect(podio[0].filas).toEqual([
        { userId: "pr-v01", valor: "5 h 30 min" },
        { userId: "pr-v02", valor: "5 h" },
        { userId: "pr-v03", valor: "4 h 30 min" },
    ]);
    expect(podio[1].filas.map((f) => f.userId)).toEqual(["pr-v01", "pr-v02", "pr-v03"]);
    expect(Object.values(b).some((v) => v.includes("Tu puesto"))).toBe(false);
    expect(xp.getTopVoz(g, 10).map((v) => v.userId)).toEqual(Array.from({ length: 10 }, (_, i) => `pr-v${String(i + 1).padStart(2, "0")}`));
    expect(xp.getTopVozMes(g, 10)[0]).toEqual({ userId: "pr-v01", voz_segundos: 5.5 * 3600 });
});

test("si participas pero no estás en el top, tu puesto sale al final de cada bloque; sin horas no sale", async () => {
    const g = nuevoGuild();
    const insertar = db.prepare("INSERT INTO xp_users (guildId, userId, voz_segundos) VALUES (?, ?, ?)");
    const mes = db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)");
    for (let i = 1; i <= 11; i++) {
        const id = `pr-v${String(i).padStart(2, "0")}`;
        insertar.run(g, id, (12 - i) * 3600);
        mes.run(g, id, (12 - i) * 1800);
    }
    insertar.run(g, "pr-v12", 0);

    const fuera = await vista(g, "pr-v11");
    const b = bloques(fuera);
    const mesKey = Object.keys(b).find((k) => k.startsWith("📅 Este mes"));
    expect(b[mesKey]).toContain("👤 Tu puesto: **#11** <@pr-v11> — **30 min**");
    expect(b["⏱️ De siempre"]).toContain("👤 Tu puesto: **#11** <@pr-v11> — **1 h**");

    const sinHoras = await vista(g, "pr-v12");
    expect(Object.values(bloques(sinHoras)).some((v) => v.includes("Tu puesto"))).toBe(false);
});

test("si los datos de voz del mes empiezan el día 1, el bloque no añade «desde el»", async () => {
    const g = nuevoGuild();
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'u', '2026-12-01', 3600)").run(g);
    const data = await vista(g, "u");
    expect(metaDe(data).podio[0].titulo).toBe("VOZ · ESTE MES");
    expect(textoV2(data)).not.toContain("desde el");
});

test("sin voz registrada en el servidor el bloque del mes no añade «desde el»", async () => {
    const g = nuevoGuild();
    const data = await vista(g, "u");
    expect(metaDe(data).tipo).toBe("cabecera");
    expect(textoV2(data)).not.toContain("desde el");
});
