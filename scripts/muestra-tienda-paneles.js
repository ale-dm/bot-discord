// 📸 Muestras reales de /tienda (#1316-#1321): portada, catálogo, inventario, confirmación de compra, compra realizada,
// mercado con su cabecera dibujada, mis ofertas, mis compras, mis deseos (con y sin nada) y su DM, gestionar
// (lista, acciones y confirmaciones) y la lámina de cada tipo. HTML autocontenido y PNG de cada
// pantalla, sacados de los payloads de verdad con datos inventados (BD en memoria, sin Discord). Uso:
//   node scripts/muestra-tienda-paneles.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir, guardarAnimacion } = require("./muestrasComun");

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
const { texto } = require("../src/systems/casino/dibujo");
const { htmlDe, svgDe } = require("./muestra-perfil-paneles");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const dibujo = require("../src/paneles/tiendaDibujo");
const { buildPortada } = require("../src/paneles/tiendaPortada");
const paneles = require("../src/paneles/tienda");
const extras = require("../src/paneles/tiendaExtras");
const tienda = require("../src/systems/tienda");
const dinero = require("../src/systems/dinero");
const deseos = require("../src/systems/tiendaDeseos");
const { mensajeDeseo } = require("../src/discord/mensajes/tiendaDeseos");
const objetos = require("../src/systems/objetos");
const guildSettings = require("../src/systems/guildSettings");
const db = require("../src/core/db");

const G = "g-muestra-tienda-1316";
const GREMIO = "Bosque Encantado";
const ANA = "muestra-ana";
const OTRO = "muestra-otro";
const VACIO = "muestra-vacio";
const SIN_USABLES = "muestra-sin-usables";
const SIN_SALDO = "muestra-sin-saldo";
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
    cuenta(SIN_SALDO, 100);
    db.prepare("UPDATE banco SET saldo = 8000 WHERE userId = ?").run(SIN_SALDO);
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
    for (let i = 0; i < 6; i++) oferta(ANA, objeto(`Mi oferta ${i + 1}`), 500 + i * 100, i + 1);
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

const TIPOS_LAMINA = [
    ["arma", "Espada del Alba"],
    ["armadura", "Escudo del robledal"],
    ["consumible", "Poción roja"],
    ["moneda", "Moneda de oro"],
    ["rol", "Corona de musgo"],
    ["coleccionable", "Libro prohibido"],
    ["otro", "Caja misteriosa"],
];
const RAREZAS_LAMINA = ["común", "raro", "épico", "legendario", null];

/** Lámina con la ficha dibujada de cada tipo y rareza, renderizada desde `dibujarObjeto`. */
async function guardarLaminaObjetos() {
    const columnas = 4;
    const anchoTarjeta = 340;
    const altoTarjeta = Math.round((anchoTarjeta * dibujo.ALTO_OBJETO) / dibujo.ANCHO_OBJETO);
    const anchoCelda = 360;
    const altoCelda = altoTarjeta + 42;
    const total = TIPOS_LAMINA.length * RAREZAS_LAMINA.length;
    const filas = Math.ceil(total / columnas);
    const ancho = columnas * anchoCelda + 40;
    const alto = filas * altoCelda + 50;
    const piezas = [];
    let i = 0;
    for (const [tipo, nombre] of TIPOS_LAMINA) {
        for (const rareza of RAREZAS_LAMINA) {
            const png = await dibujo.renderizarObjeto({ tipo, rareza, nombre });
            const x = 20 + (i % columnas) * anchoCelda;
            const y = 24 + Math.floor(i / columnas) * altoCelda;
            piezas.push(
                `<image x="${x}" y="${y}" width="${anchoTarjeta}" height="${altoTarjeta}" href="data:image/png;base64,${png.toString("base64")}"/>`,
            );
            piezas.push(
                texto({
                    x: x + 4,
                    y: y + altoTarjeta + 22,
                    texto: `${tipo} · ${rareza || "sin rareza"}`,
                    tamano: 15,
                    color: "#f4ecd8",
                    peso: 700,
                    ancla: "start",
                }),
            );
            i++;
        }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="#160a26"/>${piezas.join("")}</svg>`;
    const png = Buffer.from((await renderAsync(svg, FUENTES)).asPng());
    fs.writeFileSync(path.join(outDir, "17-lamina-objetos.png"), png);
    console.log("17-lamina-objetos.png");
}

async function main() {
    prepararDatos();
    guildSettings.setSetting(G, "tienda.buy_cooldown_sec", 5);
    guildSettings.setSetting(G, "tienda.daily_limit", 10);
    guildSettings.setSetting(G, "tienda.recompra_pct", 50);
    const datosCabecera = {
        titulo: "TIENDA DEL SERVIDOR",
        detalle: "Compra, vende y gestiona tus objetos",
        gremio: GREMIO,
        icono: "tienda",
    };
    const pngCabecera = await dibujo.renderizarCabecera(datosCabecera);
    fs.writeFileSync(path.join(outDir, "01-cabecera-tienda.png"), pngCabecera);
    console.log("01-cabecera-tienda.png");
    const objetoMuestra = { tipo: "arma", rareza: "raro", nombre: "Espada del Alba" };
    const animaciones = [
        await guardarAnimacion(
            outDir,
            "animacion-portada-tienda",
            () => dibujo.generarGifCabecera(datosCabecera),
            (tiempoMs) => dibujo.renderizarCabecera(datosCabecera, { tiempoMs }),
            dibujo.BARRIDO_MS,
        ),
        await guardarAnimacion(
            outDir,
            "animacion-ficha-objeto",
            () => dibujo.generarGifObjeto(objetoMuestra),
            (tiempoMs) => dibujo.renderizarObjeto(objetoMuestra, undefined, undefined, { tiempoMs }),
            dibujo.BARRIDO_MS,
        ),
    ];
    fs.writeFileSync(path.join(outDir, "medidas-animaciones-tienda.json"), JSON.stringify(animaciones, null, 2) + "\n");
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
    await guardarPantalla(
        "07-mercado-abierto",
        "Tienda · Mercado abierto (ofertas por filas)",
        await payloadConImagen(extras.buildMercado(ANA, 1)),
    );
    await guardarPantalla(
        "07b-mercado-sin-imagen",
        "Tienda · Mercado sin imagen (si falla el dibujo)",
        extras.buildMercado(ANA, 1, null, { sinDibujo: true }),
    );
    await guardarPantalla("07c-mis-ofertas", "Tienda · Mis ofertas por filas", extras.buildMisOfertas(ANA, 1));
    await guardarPantalla("07d-mis-ofertas-vacia", "Tienda · Mis ofertas vacía", extras.buildMisOfertas(VACIO, 1));
    await guardarPantalla("07e-gestionar-lista", "Tienda · Gestionar un objeto (lista por filas)", extras.buildElegirObjeto(ANA, null, 1));
    await guardarPantalla("07f-gestionar-vacio", "Tienda · Gestionar un objeto vacío", extras.buildElegirObjeto(VACIO));
    const objetoGestion = objetos.inventarioDe(ANA)[0];
    await guardarPantalla(
        "07g-gestionar-acciones",
        "Tienda · Acciones de un objeto (regalar, vender o poner en el mercado)",
        extras.buildAccionesObjeto(G, ANA, objetoGestion, null, 1),
    );
    await guardarPantalla(
        "07h-elegir-destinatario",
        "Tienda · Regalar: elegir destinatario",
        extras.buildElegirDestinatario(objetoGestion),
    );
    await guardarPantalla("07i-confirmar-regalo", "Tienda · Regalar: confirmación", extras.buildConfirmarRegalo(objetoGestion, OTRO));
    await guardarPantalla(
        "07j-confirmar-venta",
        "Tienda · Vender a la tienda: confirmación",
        extras.buildConfirmarVenta(objetoGestion, 75),
    );
    await guardarPantalla(
        "07k-mis-compras",
        "Tienda · Mis compras por filas",
        paneles.buildHistorialCompras(tienda.historialCompras(ANA), 1),
    );
    await guardarPantalla(
        "07l-mis-compras-vacia",
        "Tienda · Mis compras vacía",
        paneles.buildHistorialCompras(tienda.historialCompras(VACIO), 1),
    );
    await guardarPantalla("08-deseos-abierto", "Tienda · Mis deseos por filas", extras.buildDeseos(ANA, 1));
    await guardarPantalla("08b-deseos-vacio", "Tienda · Mis deseos sin nada", extras.buildDeseos(VACIO, 1));
    const deseoStock = tienda.itemsTienda().find((i) => i.nombre === "Corona de musgo");
    const deseoPrecio = tienda.itemsTienda().find((i) => i.nombre === "Espada del Alba");
    await guardarPantalla("08c-dm-deseo-stock", "DM · deseos: vuelve el stock", mensajeDeseo(deseoStock, "stock"));
    await guardarPantalla("08d-dm-deseo-precio", "DM · deseos: baja el precio", mensajeDeseo(deseoPrecio, "precio"));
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
    const espada = tienda.itemsTienda().find((i) => i.nombre === "Espada del Alba");
    const cfgTienda = guildSettings.getSettings(G).tienda;
    const conImagenDe = async (payload, userId = ANA) =>
        payloadConImagen(payload, {
            ...interaccionMuestra,
            user: { id: userId },
            member: { id: userId },
        });
    await guardarPantalla(
        "12-confirmacion-compra",
        "Tienda · Confirmar compra",
        await conImagenDe(paneles.buildConfirmacion(espada, 12500, cfgTienda, OTRO), OTRO),
    );
    await guardarPantalla(
        "13-confirmacion-sin-saldo",
        "Tienda · Confirmar compra sin saldo (con Sacar del banco)",
        await conImagenDe(paneles.buildConfirmacion(espada, 100, cfgTienda, SIN_SALDO), SIN_SALDO),
    );
    await guardarPantalla(
        "14-compra-realizada",
        "Tienda · Compra realizada",
        await conImagenDe(paneles.buildCompraRealizada(espada, "", 12500 - espada.precio)),
    );
    await guardarPantalla(
        "15-confirmacion-sin-imagen",
        "Tienda · Confirmar compra sin imagen (si falla el dibujo)",
        paneles.buildConfirmacion(espada, 12500, cfgTienda, ANA, { sinDibujo: true }),
    );
    await guardarPantalla(
        "16-compra-realizada-sin-imagen",
        "Tienda · Compra realizada sin imagen (si falla el dibujo)",
        paneles.buildCompraRealizada(espada, "", 12500 - espada.precio, { sinDibujo: true }),
    );
    await guardarLaminaObjetos();
    console.log(`Guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
