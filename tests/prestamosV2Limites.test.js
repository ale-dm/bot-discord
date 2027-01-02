// Límites de Components V2 de /prestamo (#1314): con la página llena y nombres y avisos largos, ningún panel pasa de
// 40 componentes ni de 4.000 caracteres (contando etiquetas de botones y opciones).
const db = require("../src/core/db");
const prestamos = require("../src/systems/prestamosJugadores");
const {
    pantallaPortadaPrestamos,
    pantallaPrestamos,
    pantallaInfoPrestamos,
    pantallaPrestamo,
    dmPropuesta,
} = require("../src/paneles/prestamosJugadores");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids } = require("./helpers/v2");

const G = "g-prestamos-v2-limites";
const AHORA = 1_800_000_000_000;
const DIA = 24 * 60 * 60 * 1000;
const LARGO = "p2lim-" + "u".repeat(70);
const OTRO = "p2lim-" + "o".repeat(70);
const AVISO = "❌ Un aviso de error bastante largo para probar el recorte de V2. ".repeat(15);

const insertar = (prestamista, prestatario, extra = {}) =>
    db
        .prepare(
            `INSERT INTO prestamos_jugadores
             (guildId, prestamista, prestatario, cantidad, interes_pct, total, pagado, plazo_dias, estado, creado_en,
              aceptado_en, vence_en, cerrado_en, avisado)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
            G,
            prestamista,
            prestatario,
            extra.cantidad ?? 999999,
            extra.interes ?? 50,
            extra.total ?? 1499999,
            extra.pagado ?? 0,
            extra.plazo ?? 30,
            extra.estado ?? "propuesto",
            AHORA,
            extra.estado && extra.estado !== "propuesto" ? AHORA : null,
            extra.estado && extra.estado !== "propuesto" ? AHORA + 30 * DIA : null,
            null,
            0,
        ).lastInsertRowid;

const comprobar = (payload, nombre) => {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const listaIds = ids(payload);
    expect(new Set(listaIds).size).toBe(listaIds.length);
};

beforeEach(() => {
    db.prepare("DELETE FROM prestamos_jugadores").run();
    db.prepare("DELETE FROM prestamos_duende").run();
});

test("la portada y la lista llena con nombres y avisos largos caben en los límites de V2", () => {
    db.prepare(
        `INSERT INTO prestamos_duende (userId, guildId, cantidad, total, pagado, estado, creado_en, vence_en)
         VALUES (?, ?, 1000, 1100, 0, 'deuda', ?, ?)`,
    ).run(LARGO, G, AHORA - DIA, AHORA - 1000);
    const primera = insertar(OTRO, LARGO, { estado: "propuesto" });
    for (let k = 0; k < 30; k++) {
        insertar(`${OTRO}-${k}`, LARGO, { estado: k % 3 === 0 ? "deuda" : k % 3 === 1 ? "activo" : "propuesto" });
    }
    for (let k = 0; k < 6; k++) insertar(LARGO, `${OTRO}-dado-${k}`, { estado: "activo" });
    for (let k = 0; k < 3; k++) insertar(OTRO, LARGO, { estado: "devuelto" });
    comprobar(pantallaPortadaPrestamos(LARGO, AVISO), "portada-llena");
    comprobar(pantallaPortadaPrestamos(LARGO), "portada-sin-aviso");
    comprobar(pantallaPortadaPrestamos("p2lim-vacio"), "portada-vacia");
    for (const pagina of [0, 1, 2, 3]) {
        comprobar(pantallaPrestamos(LARGO, AVISO, pagina), `lista-${pagina}`);
        comprobar(pantallaPrestamos(LARGO, "", pagina), `lista-sin-aviso-${pagina}`);
    }
    comprobar(pantallaPrestamos("p2lim-vacio", AVISO), "lista-vacia");
    comprobar(pantallaInfoPrestamos(), "info");
    comprobar(pantallaPrestamo(LARGO, primera, AVISO), "ficha-propuesta");
});

test("la ficha y el DM de propuesta con textos largos caben en los límites", () => {
    const propuesta = insertar(OTRO, LARGO, { estado: "propuesto" });
    const activo = insertar(OTRO, LARGO, { estado: "activo", pagado: 500000 });
    const deuda = insertar(OTRO, LARGO, { estado: "deuda", pagado: 1000000 });
    comprobar(pantallaPrestamo(OTRO, propuesta, AVISO), "ficha-propuesta-prestamista");
    comprobar(pantallaPrestamo(LARGO, propuesta, AVISO), "ficha-propuesta-prestatario");
    comprobar(pantallaPrestamo(LARGO, activo, AVISO), "ficha-activa-deudor");
    comprobar(pantallaPrestamo(OTRO, activo), "ficha-activa-prestamista");
    comprobar(pantallaPrestamo(LARGO, deuda), "ficha-deuda");
    comprobar(pantallaPrestamo("p2lim-nadie", activo), "ficha-ajena");
    comprobar(pantallaPrestamo(LARGO, 9999999), "ficha-inexistente");
    comprobar(dmPropuesta(prestamos.obtener(propuesta)), "dm-propuesta");
});
