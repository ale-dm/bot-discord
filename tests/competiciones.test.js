// Competiciones de apuestas (#11): cada botón cabe en su fila (máximo 5 por fila de Discord), y las cuatro nuevas
// están en DEPORTES con su clave de The Odds API. Las claves se comprueban con scripts/competicionesOdds.js.
const { DEPORTES } = require("../src/services/oddsApi");
const { trozos, MAX_FILA } = require("../src/paneles/filas");
const { buildCrearQuiniela, MAX_POR_PAGINA } = require("../src/adminPanel/apuestas/vistas");
const { botones, filas } = require("./helpers/v2");

test("trozos reparte en filas de 5 en orden", () => {
    expect(trozos([1, 2, 3, 4, 5, 6, 7])).toEqual([
        [1, 2, 3, 4, 5],
        [6, 7],
    ]);
    expect(trozos([1, 2, 3, 4, 5])).toEqual([[1, 2, 3, 4, 5]]);
    expect(trozos([])).toEqual([]);
    expect(MAX_FILA).toBe(5);
});

test("las competiciones tienen nombre, emoji y clave de la API", () => {
    expect(Object.keys(DEPORTES)).toEqual(["laliga", "premier", "champions", "mundial", "eurocopa", "copa_rey", "europa"]);
    for (const d of Object.values(DEPORTES)) {
        expect(d.name).toBeTruthy();
        expect(d.emoji).toBeTruthy();
        expect(d.apiKey).toMatch(/^soccer_/);
    }
});

test("el panel de paneladmin pone cada deporte a crear quiniela en su fila, paginado de 6 en 6", () => {
    const paginas = [0, 1].map((pagina) => buildCrearQuiniela({ pagina }));
    const ids = paginas.flatMap((p) => botones(p).map((b) => b.custom_id));
    const crear = ids.filter((id) => id.startsWith("paneladmin_apu_quiniela_"));
    expect(crear).toEqual(Object.keys(DEPORTES).map((k) => `paneladmin_apu_quiniela_${k}`));
    expect(MAX_POR_PAGINA).toBe(6);
    for (const p of paginas) {
        for (const f of filas(p)) expect(f.components.length).toBeLessThanOrEqual(5);
        const secciones = JSON.parse(JSON.stringify(p)).components[0].components.filter((c) => c.type === 9);
        for (const s of secciones) expect(s.accessory.custom_id).toMatch(/^paneladmin_apu_quiniela_/);
    }
    expect(JSON.parse(JSON.stringify(paginas[0])).components[0].components.some((c) => c.type === 9)).toBe(true);
});
