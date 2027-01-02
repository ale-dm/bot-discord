// 📸 Muestras reales de la portada de /tienda (#1316): cabecera dibujada, portada con su imagen, portada sin imagen
// (si falla el dibujo), portada sin datos y secciones abiertas con «◀ Secciones». HTML autocontenido y PNG de cada
// pantalla, sacados de los payloads de verdad con datos inventados (BD en memoria, sin Discord). Uso:
//   node scripts/muestra-tienda-paneles.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir } = require("./muestrasComun");

const outDir = prepararOutDir(process.argv[2], "muestra-tienda-paneles.js");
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
const { buildPortada } = require("../src/paneles/tiendaPortada");
const paneles = require("../src/paneles/tienda");
const extras = require("../src/paneles/tiendaExtras");
const tienda = require("../src/systems/tienda");
const dinero = require("../src/systems/dinero");
const deseos = require("../src/systems/tiendaDeseos");
const db = require("../src/core/db");

const G = "g-muestra-tienda-1316";
const GREMIO = "Bosque Encantado";
const ANA = "muestra-ana";
const OTRO = "muestra-otro";
const VACIO = "muestra-vacio";
const SIN_USABLES = "muestra-sin-usables";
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
const AHORA = Date.now();

function cuenta(id, efectivo = 5000) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}

function objeto(nombre, extra = {}) {
    return db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(
            nombre,
            extra.descripcion ?? "Un objeto de la tienda del servidor.",
            extra.tipo ?? "coleccionable",
            extra.categoria ?? "coleccionables",
            extra.rareza ?? "común",
        ).lastInsertRowid;
}

function aLaVenta(objetoId, precio, extra = {}) {
    return db
        .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento) VALUES (?, ?, ?, ?)")
        .run(objetoId, precio, extra.stock ?? null, extra.descuento ?? 0).lastInsertRowid;
}

/** Datos inventados que dan la portada de la muestra: 24 objetos, 3 ofertas, 1 agotado, 8 en inventario, etc. */
function prepararDatos() {
    db.prepare("DELETE FROM tienda").run();
    cuenta(ANA);
    cuenta(OTRO);
    cuenta(VACIO, 1000);
    cuenta(SIN_USABLES);
    const nombres = [
        "Espada del Alba",
        "Escudo del robledal",
        "Poción roja",
        "Corona de musgo",
        "Mapa del bosque",
        "Amuleto de la suerte",
        "Poción azul",
        "Poción verde",
        "Capa de viajero",
        "Linterna del gnomo",
        "Ballesta vieja",
        "Yelmo de hierro",
        "Anillo de plata",
        "Libro prohibido",
        "Catalejo de bronce",
        "Cetro de madera",
        "Mochila remendada",
        "Bota ligera",
        "Daga oxidada",
        "Pergamino antiguo",
        "Leña seca",
        "Lingote de plata",
        "Reliquia tallada",
        "Corazón de roble",
    ];
    const detalles = {
        "Espada del Alba": { descripcion: "Acero forjado en el bosque.", tipo: "arma", rareza: "raro" },
        "Escudo del robledal": { descripcion: "Robusto y pesado.", tipo: "armadura", rareza: "épico" },
        "Poción roja": { descripcion: "Cura heridas leves.", tipo: "consumible", rareza: "común" },
        "Corona de musgo": { descripcion: "Objeto único.", tipo: "rol", rareza: "legendario" },
    };
    const precios = { "Espada del Alba": 1500, "Escudo del robledal": 800, "Poción roja": 20, "Corona de musgo": 3000 };
    const stocks = { "Espada del Alba": 4, "Escudo del robledal": 2, "Corona de musgo": 0 };
    const ids = nombres.map((nombre, i) => {
        const detalle = detalles[nombre] || {};
        const tipo = detalle.tipo || (i === 2 || i === 6 || i === 7 ? "consumible" : i % 3 === 0 ? "arma" : "coleccionable");
        const id = objeto(nombre, { ...detalle, tipo, rareza: detalle.rareza || (i % 4 === 0 ? "raro" : "común") });
        aLaVenta(id, precios[nombre] ?? 100 + i * 50, {
            descuento: i === 0 || i === 6 || i === 8 ? 20 : 0,
            stock: stocks[nombre] ?? null,
        });
        return id;
    });
    for (const id of [ids[2], ids[2], ids[6], ids[7], ids[0], ids[1], ids[4], ids[5]]) {
        db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(ANA, id);
    }
    // Inventario de solo objetos no usables (para la muestra de la página sin «Gestionar» abajo).
    for (const id of [ids[0], ids[1], ids[4], ids[5], ids[8]]) {
        db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(SIN_USABLES, id);
    }
    for (let i = 0; i < 11; i++) {
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, -200, 'tienda')").run(
            ANA,
            new Date(AHORA - i * 3600000).toISOString(),
            `Compra en tienda: ${nombres[i]}`,
        );
    }
    db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, -1250, 'tienda')").run(
        ANA,
        new Date(AHORA - 12 * 3600000).toISOString(),
        "Compra en tienda: Coronel de bronce",
    );
    const tiendaIds = db
        .prepare("SELECT id FROM tienda ORDER BY id")
        .all()
        .map((r) => r.id);
    deseos.alternar(ANA, tiendaIds[0]);
    deseos.alternar(ANA, tiendaIds[3]);
    const oferta = (vendedor, objetoId, precio, horas) =>
        db
            .prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, ?, ?, ?)")
            .run(vendedor, objetoId, precio, AHORA - horas * 3600000, AHORA + 7 * 86400000);
    for (let i = 0; i < 5; i++) {
        oferta(OTRO, objeto(`Oferta de otro ${i + 1}`), 300 + i * 100, i + 1);
    }
    for (let i = 0; i < 2; i++) oferta(ANA, objeto(`Mi oferta ${i + 1}`), 500 + i * 100, i + 1);
}

const interaccionMuestra = {
    guild: { id: G, name: GREMIO, members: { cache: new Map(), fetch: async () => null } },
    user: { id: ANA },
    member: { id: ANA },
};

async function payloadConImagen(payload, interaction = interaccionMuestra) {
    const prep = await prepararImagen(interaction, payload);
    if (prep.conImagen) return prep.payload;
    return prep.fallback ? prep.fallback() : payload;
}

async function guardarPantalla(nombre, titulo, payload) {
    fs.writeFileSync(path.join(outDir, `${nombre}.html`), htmlDe(payload, titulo, { emojis: true }), "utf8");
    const png = Buffer.from((await renderAsync(svgDe(payload, { emojis: true }), FUENTES)).asPng());
    fs.writeFileSync(path.join(outDir, `${nombre}.png`), png);
    console.log(`${nombre}.html · ${nombre}.png`);
}

async function main() {
    prepararDatos();
    const datosCabecera = {
        titulo: "TIENDA DEL SERVIDOR",
        detalle: "Compra, vende y gestiona tus objetos",
        gremio: GREMIO,
        icono: "tienda",
    };
    const pngCabecera = await dibujo.renderizarCabecera(datosCabecera);
    fs.writeFileSync(path.join(outDir, "01-cabecera-tienda.png"), pngCabecera);
    console.log("01-cabecera-tienda.png");
    const pngCabeceraCatalogo = await dibujo.renderizarCabecera({
        titulo: "PÁGINA 1 DE 6",
        detalle: "24 objetos · 3 en oferta",
        gremio: "",
        icono: "catalogo",
    });
    fs.writeFileSync(path.join(outDir, "01b-cabecera-catalogo.png"), pngCabeceraCatalogo);
    console.log("01b-cabecera-catalogo.png");

    await guardarPantalla("02-portada", "Tienda · portada", await payloadConImagen(buildPortada(ANA, { guildName: GREMIO })));
    await guardarPantalla(
        "03-catalogo-abierto",
        "Tienda · Catálogo abierto",
        await payloadConImagen(paneles.buildTiendaPage(tienda.itemsTienda(), 1, false, {})),
    );
    await guardarPantalla(
        "04-inventario-abierto",
        "Tienda · Inventario abierto (usables y no usables)",
        await payloadConImagen(paneles.buildInventario(ANA, 1)),
    );
    await guardarPantalla(
        "04b-inventario-sin-usables",
        "Tienda · Inventario sin usables (sin Gestionar abajo)",
        await payloadConImagen(paneles.buildInventario(SIN_USABLES, 1), {
            ...interaccionMuestra,
            user: { id: SIN_USABLES },
            member: { id: SIN_USABLES },
        }),
    );
    await guardarPantalla(
        "04c-inventario-vacio",
        "Tienda · Inventario vacío",
        await payloadConImagen(paneles.buildInventario(VACIO, 1), {
            ...interaccionMuestra,
            user: { id: VACIO },
            member: { id: VACIO },
        }),
    );
    await guardarPantalla(
        "05-portada-sin-imagen",
        "Tienda · portada sin imagen (si falla el dibujo)",
        buildPortada(ANA, { guildName: GREMIO, sinDibujo: true }),
    );
    await guardarPantalla(
        "06-portada-sin-datos",
        "Tienda · portada de alguien sin compras, inventario ni deseos",
        await payloadConImagen(buildPortada(VACIO, { guildName: GREMIO }), {
            ...interaccionMuestra,
            user: { id: VACIO },
            member: { id: VACIO },
        }),
    );
    await guardarPantalla("07-mercado-abierto", "Tienda · Mercado abierto", extras.buildMercado(ANA, 1));
    await guardarPantalla("08-deseos-abierto", "Tienda · Mis deseos abierto", extras.buildDeseos(ANA));
    const filtrosSinNada = { categoria: "no-existe" };
    await guardarPantalla(
        "09-catalogo-sin-resultados",
        "Tienda · Catálogo filtrado sin resultados",
        await payloadConImagen(paneles.buildTiendaPage(tienda.itemsTienda(filtrosSinNada), 1, false, filtrosSinNada)),
    );
    await guardarPantalla(
        "10-catalogo-sin-imagen",
        "Tienda · Catálogo sin imagen (si falla el dibujo)",
        paneles.buildTiendaPage(tienda.itemsTienda(), 1, false, {}, { sinDibujo: true }),
    );
    await guardarPantalla(
        "11-catalogo-vacio",
        "Tienda · Catálogo vacío",
        await payloadConImagen(paneles.buildTiendaPage([], 1, false, {})),
    );
    console.log(`Guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
