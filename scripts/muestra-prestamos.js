// 📸 Muestras de /prestamo en Components V2 (#1314, #1324, #1325): la portada con el préstamo del Duende, la lista
// entre jugadores, la ficha y el DM de propuesta con su dibujo, y el formulario. HTML autocontenido y PNG por pantalla,
// sacados de los payloads reales de los paneles con datos inventados (BD en memoria, sin Discord).
// Uso: node scripts/muestra-prestamos.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir, esc, json, guardarAnimacion } = require("./muestrasComun");

const outDir = prepararOutDir(process.argv[2], "muestra-prestamos.js");
fs.mkdirSync(outDir, { recursive: true });
process.env.DB_PATH = ":memory:";
process.env.LOG_DIR = path.join(outDir, "logs");
process.env.DATA_DIR = path.join(outDir, "data");
process.env.LOG_CONSOLE_LEVEL = "off";
process.env.LOG_LEVEL = "error";
fs.mkdirSync(process.env.LOG_DIR, { recursive: true });
fs.mkdirSync(process.env.DATA_DIR, { recursive: true });

const { renderAsync } = require("@resvg/resvg-js");
const { htmlDe, svgDe } = require("./muestra-perfil-paneles");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const dibujo = require("../src/paneles/tiendaDibujo");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const prestamos = require("../src/systems/prestamosJugadores");
const prestamosDuende = require("../src/systems/prestamos");
const {
    pantallaPortadaPrestamos,
    pantallaPrestamos,
    pantallaInfoPrestamos,
    pantallaPrestamo,
    dmPropuesta,
    modalPagar,
} = require("../src/paneles/prestamosJugadores");

const FUENTES = {
    font: {
        fontFiles: [
            path.join(__dirname, "../assets/fonts/Outfit-Regular.ttf"),
            path.join(__dirname, "../assets/fonts/Outfit-Bold.ttf"),
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/opentype/unifont/unifont_upper.otf",
        ],
        loadSystemFonts: false,
        defaultFontFamily: "Outfit",
    },
};

const G = "g-muestra-prestamos";
const DIA = prestamos.DIA_MS;
const AHORA = Date.now();
const ANA = "muestra-ana";
const LUIS = "muestra-luis";

const miembrosMuestra = new Map([
    [ANA, { displayName: "Hada", user: { username: "Hada" } }],
    [LUIS, { displayName: "Gnomo", user: { username: "Gnomo" } }],
    ["muestra-otro", { displayName: "Trasgo", user: { username: "Trasgo" } }],
    ["muestra-vacio", { displayName: "Duende", user: { username: "Duende" } }],
]);
const interaccionMuestra = {
    guild: { id: G, name: "Bosque Encantado", members: { cache: miembrosMuestra } },
    user: { id: ANA },
    member: { id: ANA },
};

async function payloadConImagen(payload) {
    const prep = await prepararImagen(interaccionMuestra, payload);
    if (prep.conImagen) return prep.payload;
    return prep.fallback ? prep.fallback() : payload;
}

async function guardarPantalla(archivo, nombre, construir) {
    const payload = await payloadConImagen(await construir());
    fs.writeFileSync(path.join(outDir, `${archivo}.html`), htmlDe(payload, nombre, { emojis: true }), "utf8");
    const png = Buffer.from((await renderAsync(svgDe(payload, { emojis: true }), FUENTES)).asPng());
    fs.writeFileSync(path.join(outDir, `${archivo}.png`), png);
    console.log(`${archivo}.html · ${archivo}.png`);
}

function usuario(id, banco = 50000, efectivo = 20000) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET saldo = ?, enMano = ? WHERE userId = ?").run(banco, efectivo, id);
    return id;
}

const proponer = (prestamista, prestatario, cantidad, interes, dias, cuando = AHORA) => {
    const r = prestamos.proponer({ guildId: G, prestamista, prestatario, cantidad, interes, dias }, cuando);
    if (!r.ok) throw new Error(r.motivo);
    return r.prestamo;
};

function htmlModal(payload, nombre) {
    const j = json(payload);
    const campos = (j.components || [])
        .flatMap((r) => r.components || [])
        .filter((c) => c.type === 4)
        .map(
            (c) =>
                `<label style="display:flex;flex-direction:column;gap:5px;color:#b5bac1;font-size:13px;margin-bottom:14px">` +
                `<span>${esc(c.label)}</span><input disabled value="${esc(c.value || c.placeholder || "")}" ` +
                `style="background:#1e1f22;border:1px solid #111214;border-radius:4px;padding:9px;color:#f2f3f5">` +
                `</label>`,
        )
        .join("");
    return (
        `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(nombre)}</title><style>` +
        `body{background:#313338;font-family:system-ui,sans-serif;margin:0;padding:24px;color:#dbdee1}` +
        `h2{font-size:13px;color:#949ba4;font-weight:400;margin:0 0 12px}` +
        `.modal{max-width:480px;background:#313338;border:1px solid #1e1f22;border-radius:8px;padding:20px;box-shadow:0 8px 24px #0008}` +
        `.titulo{font-weight:700;font-size:18px;color:#f2f3f5;margin-bottom:16px}` +
        `.pie{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}` +
        `.b{background:#4e5058;color:#fff;border-radius:4px;padding:7px 14px;font-size:13px}` +
        `.b.primary{background:#5865f2}` +
        `</style></head><body><h2>${esc(nombre)}</h2><div class="modal"><div class="titulo">${esc(j.title)}</div>` +
        `${campos}<div class="pie"><span class="b">Cancelar</span><span class="b primary">Enviar</span></div></div></body></html>`
    );
}

async function main() {
    usuario(ANA);
    usuario(LUIS);
    usuario("muestra-otro");
    usuario("muestra-vacio", 1000, 1000);

    // Préstamo abierto del Duende de Ana.
    prestamosDuende.aceptar(ANA, 1000, G, AHORA - 5 * DIA);
    db.prepare("UPDATE prestamos_duende SET vence_en = ? WHERE userId = ? AND estado = 'activo'").run(AHORA + 2 * DIA, ANA);

    // Propuesta de Ana a Luis, pendiente de aceptar o rechazar.
    const propuesta = proponer(ANA, LUIS, 1000, 10, 7);
    // Propuesta de Luis a Ana, para que la lista de Ana tenga dados y recibidos.
    proponer(LUIS, ANA, 800, 5, 5);

    // Préstamo activo con un pago a plazos ya hecho.
    const activo = proponer(ANA, LUIS, 2000, 15, 14, AHORA - 2 * DIA);
    prestamos.aceptar(activo.id, LUIS, AHORA - 2 * DIA + 1);
    prestamos.pagar(activo.id, LUIS, 500, AHORA - DIA);

    // Préstamo vencido y en deuda.
    const deuda = proponer(ANA, LUIS, 3000, 20, 1, AHORA - 3 * DIA);
    prestamos.aceptar(deuda.id, LUIS, AHORA - 3 * DIA + 1);
    db.prepare("UPDATE prestamos_jugadores SET estado = 'deuda', pagado = 1000, vence_en = ? WHERE id = ?").run(AHORA - 2 * DIA, deuda.id);

    // Préstamo ya devuelto.
    const devuelto = proponer(ANA, LUIS, 1000, 0, 3, AHORA - 5 * DIA);
    prestamos.aceptar(devuelto.id, LUIS, AHORA - 5 * DIA + 1);
    const totalDevuelto = prestamos.obtener(devuelto.id).total;
    db.prepare("UPDATE prestamos_jugadores SET estado = 'devuelto', pagado = ?, cerrado_en = ? WHERE id = ?").run(
        totalDevuelto,
        AHORA - DIA,
        devuelto.id,
    );

    // Página llena con ids y aviso largos.
    const LARGO = "muestra-largo-" + "u".repeat(60);
    usuario(LARGO, 50000, 1000);
    miembrosMuestra.set(LARGO, {
        displayName: "Un nombre larguísimo de persona que presta y debe dinero",
        user: { username: LARGO },
    });
    const insertar = db.prepare(
        `INSERT INTO prestamos_jugadores
         (guildId, prestamista, prestatario, cantidad, interes_pct, total, pagado, plazo_dias, estado, creado_en,
          aceptado_en, vence_en, cerrado_en, avisado)
         VALUES (?, ?, ?, 999999, 50, 1499999, 0, 30, ?, ?, ?, ?, NULL, 0)`,
    );
    for (let k = 0; k < 25; k++) {
        insertar.run(G, `${LARGO}-presta-${k}`, LARGO, k % 2 ? "activo" : "deuda", AHORA, AHORA, AHORA + 30 * DIA);
    }
    for (let k = 0; k < 5; k++) {
        insertar.run(G, LARGO, `${LARGO}-debe-${k}`, "propuesto", AHORA, null, null);
    }

    const datosCabecera = {
        titulo: "PRÉSTAMOS",
        detalle: "Del Duende y entre jugadores",
        gremio: "",
        icono: "prestamos",
    };
    const animacion = await guardarAnimacion(
        outDir,
        "animacion-portada-prestamos",
        () => dibujo.generarGifCabecera(datosCabecera),
        (tiempoMs) => dibujo.renderizarCabecera(datosCabecera, { tiempoMs }),
        dibujo.BARRIDO_MS,
    );
    fs.writeFileSync(path.join(outDir, "medidas-animacion-prestamos.json"), JSON.stringify(animacion, null, 2) + "\n");
    const pantallas = [
        ["07-prestamos-portada", "Préstamos · Portada (Duende y entre jugadores)", () => pantallaPortadaPrestamos(ANA)],
        ["07b-portada-sin-prestamos", "Préstamos · Portada sin ningún préstamo", () => pantallaPortadaPrestamos("muestra-vacio")],
        [
            "07c-portada-sin-imagen",
            "Préstamos · Portada sin imagen (si falla el dibujo)",
            () => pantallaPortadaPrestamos(ANA, "", { sinDibujo: true }),
        ],
        ["08-prestamos-entre-jugadores", "Préstamos · Entre jugadores (sección abierta)", () => pantallaPrestamos(ANA)],
        ["08b-entre-jugadores-vacia", "Préstamos · Entre jugadores sin préstamos", () => pantallaPrestamos("muestra-vacio")],
        [
            "08c-entre-jugadores-aviso",
            "Préstamos · Entre jugadores con aviso",
            () => pantallaPrestamos(LUIS, "✅ Aceptado: tienes **2.000** 🪙 más en el banco."),
        ],
        [
            "08d-entre-jugadores-nombres-largos",
            "Préstamos · Entre jugadores llena con nombres y aviso largos",
            () => pantallaPrestamos(LARGO, "❌ Un aviso de error bastante largo para probar el recorte de V2. ".repeat(6), 0),
        ],
        ["09-prestamo-ficha-propuesta", "Préstamos · Propuesta vista por quien presta", () => pantallaPrestamo(ANA, propuesta.id)],
        [
            "10-prestamo-ficha-propuesta-prestatario",
            "Préstamos · Propuesta vista por quien recibe",
            () => pantallaPrestamo(LUIS, propuesta.id),
        ],
        ["11-prestamo-ficha-activa", "Préstamos · Ficha activa vista por quien debe", () => pantallaPrestamo(LUIS, activo.id)],
        ["12-prestamo-ficha-deuda", "Préstamos · Ficha en deuda", () => pantallaPrestamo(LUIS, deuda.id)],
        ["13-prestamo-ficha-devuelta", "Préstamos · Ficha devuelta", () => pantallaPrestamo(LUIS, devuelto.id)],
        [
            "09b-prestamo-ficha-sin-imagen",
            "Préstamos · Ficha sin imagen (si falla el dibujo)",
            () => pantallaPrestamo(LUIS, activo.id, "", { sinDibujo: true }),
        ],
        [
            "14-prestamo-dm-propuesta",
            "Préstamos · DM de propuesta",
            () => dmPropuesta(prestamos.obtener(propuesta.id), { nombrePrestamista: "Hada" }),
        ],
        [
            "14b-prestamo-dm-propuesta-sin-imagen",
            "Préstamos · DM de propuesta sin imagen (si falla el dibujo)",
            () => dmPropuesta(prestamos.obtener(propuesta.id), { nombrePrestamista: "Hada", sinDibujo: true }),
        ],
        ["15-prestamos-info", "Préstamos · Explicación de ℹ️ Info", () => pantallaInfoPrestamos()],
    ];
    for (const [archivo, nombre, construir] of pantallas) await guardarPantalla(archivo, nombre, construir);

    fs.writeFileSync(
        path.join(outDir, "16-modal-pagar.html"),
        htmlModal(modalPagar(prestamos.obtener(activo.id)), "Préstamos · Formulario de pagar una parte"),
        "utf8",
    );
    console.log("16-modal-pagar.html");
    console.log(`Guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
