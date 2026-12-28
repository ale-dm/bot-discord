// 📸 Muestras del dibujo de /perfil (#1070) con datos inventados: tarjeta grande, cabeceras, tarjetas por
// rango, casos límite y las tres animaciones (GIF + fotogramas), sin conectar con Discord ni tocar la BD. Uso:
//   node scripts/muestra-perfil.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { monitorEventLoopDelay } = require("perf_hooks");
const { GifReader } = require("omggif");

const outDir = process.argv[2] && path.resolve(process.argv[2]);
if (!outDir) {
    console.error("Uso: node scripts/muestra-perfil.js <carpeta-temporal-fuera-del-repo>");
    process.exit(1);
}
const root = path.resolve(__dirname, "..");
if (outDir === root || outDir.startsWith(root + path.sep)) {
    console.error("La salida tiene que quedar fuera del repositorio.");
    process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
process.env.DB_PATH = ":memory:";
process.env.LOG_DIR = path.join(outDir, "logs");
process.env.DATA_DIR = path.join(outDir, "data");
process.env.LOG_CONSOLE_LEVEL = "off";
fs.mkdirSync(process.env.LOG_DIR, { recursive: true });
fs.mkdirSync(process.env.DATA_DIR, { recursive: true });

const { renderizarPng } = require("../src/systems/casino/dibujo");
const dib = require("../src/paneles/perfilDibujo");
const { generarMuestrasPaneles } = require("./muestra-perfil-paneles");

const BARRAS_MUESTRA = [
    23.4, 42.9, 15.6, 54.6, 70.2, 35.1, 7.8, 46.8, 58.5, 31.2, 27.3, 62.4, 74.1, 39, 50.7, 19.5, 66.3, 78, 42.9, 54.6, 35.1, 23.4, 46.8,
    70.2, 58.5, 39, 50.7, 62.4, 74.1, 68.64,
];
const CABECERAS = ["Juegos", "Logros", "Rankings", "Pase", "Mis ajustes", "Pendiente", "Movimientos", "Recompensas", "Comparar"];
const RANGOS_MUESTRA = [
    ["bronce", "BRONCE", 5],
    ["hierro", "HIERRO", 8],
    ["plata", "PLATA", 13],
    ["oro", "ORO", 18],
    ["platino", "PLATINO", 23],
    ["diamante", "DIAMANTE", 33],
    ["master", "MASTER", 43],
    ["grandmaster", "GRANDMASTER", 53],
    ["perro", "PERRO", 63],
    ["mamut", "MAMUT", 73],
];
const ANIMACIONES = [
    ["tarjeta", "animacion-tarjeta", 1700, { bucle: false, ancho: 700 }],
    ["podio", "animacion-podio", 1900, {}],
    ["pase", "animacion-pase", 2100, {}],
];

function avatarSvg() {
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
        `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f9d9a"/>` +
        `<stop offset="1" stop-color="#1b6a45"/></linearGradient></defs>` +
        `<rect width="256" height="256" fill="url(#b)"/>` +
        `<path d="M50 120L128 30L206 120Z" fill="#b3243b"/>` +
        `<circle cx="128" cy="142" r="78" fill="#8a5a3c"/><circle cx="128" cy="160" r="58" fill="#f4d0a8"/>` +
        `<circle cx="106" cy="150" r="7" fill="#160a26"/><circle cx="150" cy="150" r="7" fill="#160a26"/>` +
        `<path d="M108 180Q128 195 148 180" stroke="#8a3a2a" stroke-width="6" fill="none" stroke-linecap="round"/>` +
        `<path d="M74 190Q128 230 182 190" stroke="#f4ecd8" stroke-width="12" fill="none" stroke-linecap="round"/></svg>`
    );
}

function tarjetaBase(avatar, extra = {}) {
    return {
        nombre: "DuendeDePrueba",
        rango: "PLATINO",
        nivel: 27,
        xp: 1340,
        xpNecesidad: 2000,
        puesto: 4,
        vitrina: ["Madrugador", "Racha de 30", "Cinéfilo"],
        xpDias: BARRAS_MUESTRA,
        media: 62,
        avatar,
        ...extra,
    };
}

function datosPodio(avatar) {
    return {
        titulo: "XP DEL MES",
        primero: { nombre: "Gnomo", xp: 12480, avatar },
        segundo: { nombre: "Trasgo", xp: 8920, avatar },
        tercero: { nombre: "Hada", xp: 7310, avatar },
    };
}

function datosPase() {
    return {
        titulo: "TEMPORADA 3",
        restante: "quedan 12d 5h",
        actual: 4,
        niveles: ["100", "200", "300", "400", "500 + objeto", "600", "700", "800", "900", "1000 + objeto"],
    };
}

async function crearHoja(nombre, imagenes, { columnas = 2, ancho = 700, alto = 210, gap = 20 } = {}) {
    const filas = Math.ceil(imagenes.length / columnas);
    const anchoHoja = gap + columnas * (ancho + gap);
    const altoHoja = gap + filas * (alto + gap);
    const piezas = imagenes.map((png, i) => {
        const col = i % columnas;
        const fila = Math.floor(i / columnas);
        const x = gap + col * (ancho + gap);
        const y = gap + fila * (alto + gap);
        return `<image x="${x}" y="${y}" width="${ancho}" height="${alto}" ` + `href="data:image/png;base64,${png.toString("base64")}"/>`;
    });
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${anchoHoja}" height="${altoHoja}">` +
        `<rect width="${anchoHoja}" height="${altoHoja}" fill="#2b2d31"/>${piezas.join("")}</svg>`;
    const png = await renderizarPng(svg);
    fs.writeFileSync(path.join(outDir, `${nombre}.png`), png);
    return png;
}

async function medir(fn) {
    const hist = monitorEventLoopDelay({ resolution: 1 });
    hist.enable();
    const inicio = performance.now();
    try {
        const resultado = await fn();
        const ms = performance.now() - inicio;
        hist.disable();
        const maxBloqueoMs = Number.isFinite(hist.max) && hist.max > 0 ? Math.round(hist.max / 1e6) : 0;
        return { resultado, ms, maxBloqueoMs };
    } catch (e) {
        hist.disable();
        throw e;
    }
}

async function main() {
    const avatar = await renderizarPng(avatarSvg());
    fs.writeFileSync(path.join(outDir, "avatar-inventado.png"), avatar);
    const base = tarjetaBase(avatar);
    const imagenesTarjeta = [];

    async function guardarTarjeta(nombre, datos) {
        const png = await dib.renderizarTarjeta(datos);
        fs.writeFileSync(path.join(outDir, `${nombre}.png`), png);
        imagenesTarjeta.push(png);
        return png;
    }

    await guardarTarjeta("tarjeta-perfil", base);
    await guardarTarjeta(
        "tarjeta-limite-nombre-largo",
        tarjetaBase(avatar, {
            nombre: "Un nombre de usuario larguísimo que no cabe ni de lejos en la tarjeta del perfil",
            rango: "UN RANGO TAMBIÉN BASTANTE LARGO PARA RECORTAR SIN SALIRSE",
        }),
    );
    await guardarTarjeta(
        "tarjeta-limite-emojis",
        tarjetaBase(avatar, {
            nombre: "🐉 María 🔥 del Bosque ✨ 中文 ★★★",
            rango: "🎮 Rango con emojis 🕹️ ✨",
            vitrina: ["🏅 Madrugador", "🔥 Racha de 30", "💎 Leyenda ★"],
        }),
    );
    await guardarTarjeta("tarjeta-limite-sin-avatar", tarjetaBase(null, { nombre: "Ana" }));
    await guardarTarjeta("tarjeta-limite-vitrina-vacia", tarjetaBase(avatar, { vitrina: [] }));
    await crearHoja("hoja-casos-limite", imagenesTarjeta, { ancho: 700, alto: 415 });

    const imagenesCabecera = [];
    for (const titulo of CABECERAS) {
        const png = await dib.renderizarCabecera({ titulo, nombre: "DuendeDePrueba", avatar });
        const slug = titulo.toLowerCase().replace(/\s+/g, "-");
        fs.writeFileSync(path.join(outDir, `cabecera-${slug}.png`), png);
        imagenesCabecera.push(png);
    }
    await crearHoja("hoja-cabeceras", imagenesCabecera, { ancho: 700, alto: 120 });

    const imagenesRango = [];
    async function guardarRango(slug, datos) {
        const png = await dib.renderizarTarjetaRango(datos);
        fs.writeFileSync(path.join(outDir, `rango-${slug}.png`), png);
        imagenesRango.push(png);
    }
    for (const [slug, rango, nivel] of RANGOS_MUESTRA) {
        await guardarRango(slug, { nombre: "DuendeDePrueba", rango, nivel, xp: 250, xpNecesidad: 380, avatar });
    }
    await guardarRango("sin-rango", { nombre: "DuendeDePrueba", rango: "SIN RANGO", nivel: 1, xp: 250, xpNecesidad: 380 });
    await guardarRango("desconocido", { nombre: "DuendeDePrueba", rango: "LEYENDA", nivel: 12, xp: 250, xpNecesidad: 380 });
    await guardarRango("limite-nombre-emojis", {
        nombre: "🐉 Un nombre larguísimo con emojis 🔥 中文",
        rango: "MASTER",
        nivel: 43,
        progreso: 0.66,
        avatar,
    });
    await crearHoja("hoja-rangos", imagenesRango, { ancho: 700, alto: 210 });

    const datosPorTipo = { tarjeta: base, podio: datosPodio(avatar), pase: datosPase() };
    const medidas = [];
    for (const [tipo, nombreArchivo, finMs, opcionesGif] of ANIMACIONES) {
        const datos = datosPorTipo[tipo];
        const { resultado: gif, ms, maxBloqueoMs } = await medir(() => dib.generarGifDe(tipo, datos, opcionesGif));
        const ruta = path.join(outDir, `${nombreArchivo}.gif`);
        fs.writeFileSync(ruta, gif);
        const lector = new GifReader(gif);
        const fotogramas = [];
        for (const [sufijo, tiempo] of [
            ["inicio", 0],
            ["medio", Math.round(finMs / 2)],
            ["final", finMs],
        ]) {
            const png = await dib.renderizarFotograma(tipo, datos, tiempo);
            const rutaFrame = path.join(outDir, `${nombreArchivo}-${sufijo}.png`);
            fs.writeFileSync(rutaFrame, png);
            fotogramas.push(rutaFrame);
        }
        medidas.push({
            tipo,
            archivo: ruta,
            ms: Math.round(ms),
            bytes: gif.length,
            kb: Math.round(gif.length / 1024),
            maxBloqueoMs,
            ancho: lector.width,
            alto: lector.height,
            fotogramas: lector.numFrames(),
            loop: lector.loopCount(),
            framesPng: fotogramas,
        });
        console.log(
            `${nombreArchivo}.gif: ${Math.round(ms)} ms, ${(gif.length / 1024).toFixed(1)} KB, ` +
                `${lector.width}×${lector.height}, ${lector.numFrames()} fotogramas, bloqueo máx ${maxBloqueoMs} ms`,
        );
    }
    fs.writeFileSync(path.join(outDir, "medidas.json"), JSON.stringify(medidas, null, 2), "utf8");
    const medidas684 = [];
    for (const [nombre, tarea] of [
        ["tarjeta-fija", () => dib.renderizarTarjeta(base)],
        ["tarjeta-animada", () => dib.generarGifTarjeta(base, { bucle: false, ancho: 700 })],
        ["cabecera", () => dib.renderizarCabecera({ titulo: "Logros", nombre: "DuendeDePrueba", avatar })],
    ]) {
        const { resultado: buffer, ms, maxBloqueoMs } = await medir(tarea);
        const nombreArchivo = nombre === "cabecera" ? "medida-cabecera.png" : `${nombre}.${nombre === "tarjeta-animada" ? "gif" : "png"}`;
        if (nombre !== "tarjeta-animada") fs.writeFileSync(path.join(outDir, nombreArchivo), buffer);
        medidas684.push({
            nombre,
            ms: Math.round(ms),
            bytes: buffer.length,
            kb: Number((buffer.length / 1024).toFixed(1)),
            maxBloqueoMs,
            archivo: nombre === "tarjeta-animada" ? "animacion-tarjeta.gif" : nombreArchivo,
        });
        console.log(`${nombre}: ${Math.round(ms)} ms, ${(buffer.length / 1024).toFixed(1)} KB, bloqueo máx ${maxBloqueoMs} ms`);
    }
    fs.writeFileSync(path.join(outDir, "medidas-684.json"), JSON.stringify(medidas684, null, 2), "utf8");
    const paneles = await generarMuestrasPaneles(outDir, { avatar });
    console.log(`Muestras de pantallas de /perfil (${paneles.length} PNG + HTML) en ${outDir}`);
    console.log(`Muestras guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
