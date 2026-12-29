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
const ESTILOS_RANGO_MUESTRA = [
    ["sin-rango", "SIN RANGO", 1],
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
    ["podio", "animacion-podio", 1900, { bucle: false, ancho: 700 }],
    ["pase", "animacion-pase", 2100, { bucle: false, ancho: 700 }],
    ["economia", "animacion-economia", 1500, { bucle: false, ancho: 700 }],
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
    const etiquetas = ["100", "200", "300", "400", "500 + objeto", "600", "700", "800", "900", "1000 + objeto"];
    return {
        titulo: "TEMPORADA 3",
        restante: "quedan 12d 5h",
        actual: 4,
        inicio: 1,
        niveles: etiquetas.map((etiqueta, i) => ({
            etiqueta,
            estado: i < 3 ? "cobrado" : i === 3 ? "alcanzado" : "por_alcanzar",
        })),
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

    // 🖼️ Tarjeta grande por rango (#692): los once estilos, un caso de nombre largo sin avatar y la animación con
    // cada patrón (para comprobar que sigue saliendo dentro del límite de 2 s).
    const medidas692 = [];
    for (const [clave, rango, nivel] of ESTILOS_RANGO_MUESTRA) {
        const datos = tarjetaBase(avatar, { rango, estilo: clave, nivel, xp: 250, xpNecesidad: 380 });
        const { resultado: png, ms, maxBloqueoMs } = await medir(() => dib.renderizarTarjeta(datos));
        const archivo = `tarjeta-estilo-${clave}.png`;
        fs.writeFileSync(path.join(outDir, archivo), png);
        medidas692.push({
            nombre: `tarjeta-estilo-${clave}`,
            archivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${archivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    const pngLargoSinAvatar = await dib.renderizarTarjeta(
        tarjetaBase(null, {
            nombre: "Un nombre de usuario larguísimo con emojis 🐉✨ y 中文 que no cabe en la tarjeta",
            rango: "DIAMANTE",
            estilo: "diamante",
            nivel: 33,
        }),
    );
    fs.writeFileSync(path.join(outDir, "tarjeta-estilo-nombre-largo-sin-avatar.png"), pngLargoSinAvatar);
    for (const [clave, rango, nivel] of ESTILOS_RANGO_MUESTRA) {
        const datos = tarjetaBase(avatar, { rango, estilo: clave, nivel, xp: 250, xpNecesidad: 380 });
        const { resultado: gif, ms, maxBloqueoMs } = await medir(() => dib.generarGifTarjeta(datos, { bucle: false, ancho: 700 }));
        const archivo = `animacion-tarjeta-${clave}.gif`;
        fs.writeFileSync(path.join(outDir, archivo), gif);
        const lector = new GifReader(gif);
        medidas692.push({
            nombre: `animacion-tarjeta-${clave}`,
            archivo,
            ms: Math.round(ms),
            bytes: gif.length,
            kb: Number((gif.length / 1024).toFixed(1)),
            maxBloqueoMs,
            ancho: lector.width,
            alto: lector.height,
            fotogramas: lector.numFrames(),
        });
        console.log(
            `${archivo}: ${Math.round(ms)} ms, ${(gif.length / 1024).toFixed(1)} KB, ` +
                `${lector.width}×${lector.height}, ${lector.numFrames()} fotogramas, bloqueo máx ${maxBloqueoMs} ms`,
        );
    }
    for (const [clave, rango, nivel] of ESTILOS_RANGO_MUESTRA.filter(([c]) => ["platino", "oro"].includes(c))) {
        const datos = tarjetaBase(avatar, { rango, estilo: clave, nivel, xp: 250, xpNecesidad: 380 });
        const final = await dib.renderizarFotograma("tarjeta", datos, 1500);
        fs.writeFileSync(path.join(outDir, `animacion-tarjeta-${clave}-final.png`), final);
    }
    fs.writeFileSync(path.join(outDir, "medidas-692.json"), JSON.stringify(medidas692, null, 2), "utf8");

    const datosPorTipo = {
        tarjeta: base,
        podio: datosPodio(avatar),
        pase: datosPase(),
        economia: { nombre: "DuendeDePrueba", efectivo: 12300, banco: 48200, negocios: 25000, cripto: 9500, propio: true },
    };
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

    // 📊 Casos límite y medidas de las imágenes de #1074 (podio y camino del pase).
    const podioUno = { titulo: "SOLO UNA PERSONA", primero: { nombre: "Duende", valor: "1.200 XP", avatar } };
    const podioDos = {
        titulo: "DOS PERSONAS",
        primero: { nombre: "Duende", valor: "1.200 XP", avatar },
        segundo: { nombre: "Trasgo", valor: "800 XP" },
    };
    const podioLargo = {
        titulo: "NOMBRES LARGOS",
        primero: { nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文 que no cabe", valor: "12.480 XP" },
        segundo: { nombre: "Otro nombre bastante largo para el podio", valor: "8.920 XP" },
        tercero: { nombre: "Hada", valor: "7.310 XP" },
    };
    const podioVoz = {
        bloques: [
            { titulo: "VOZ · ESTE MES", filas: [podioDos.primero, podioDos.segundo] },
            { titulo: "VOZ · DE SIEMPRE", filas: [podioDos.primero, { nombre: "Hada", valor: "4 h", avatar }] },
        ],
    };
    const paseSinXp = {
        titulo: "TEMPORADA 6",
        restante: "quedan 15d 0h",
        actual: 1,
        inicio: 1,
        niveles: datosPase().niveles.map((n, i) => ({ ...n, estado: i === 0 ? "alcanzado" : "por_alcanzar" })),
    };
    const paseNivel14 = {
        titulo: "TEMPORADA 6",
        restante: "quedan 3d 2h",
        actual: 14,
        inicio: 11,
        niveles: datosPase().niveles.map((n, i) => ({ ...n, estado: i < 3 ? "cobrado" : i === 3 ? "alcanzado" : "por_alcanzar" })),
    };
    const limites1074 = [
        ["podio-caso-1-persona.png", () => dib.renderizarPodio(podioUno)],
        ["podio-caso-2-personas.png", () => dib.renderizarPodio(podioDos)],
        ["podio-caso-nombre-largo.png", () => dib.renderizarPodio(podioLargo)],
        ["podio-caso-dos-bloques.png", () => dib.renderizarPodio(podioVoz)],
        ["pase-caso-sin-xp.png", () => dib.renderizarCaminoPase(paseSinXp)],
        ["pase-caso-nivel-14.png", () => dib.renderizarCaminoPase(paseNivel14)],
    ];
    const medidas1074 = [];
    for (const [nombreArchivo, tarea] of limites1074) {
        const { resultado: png, ms, maxBloqueoMs } = await medir(tarea);
        fs.writeFileSync(path.join(outDir, nombreArchivo), png);
        medidas1074.push({
            nombre: nombreArchivo.replace(/\.png$/, ""),
            archivo: nombreArchivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${nombreArchivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    for (const [nombre, tarea, extension] of [
        ["podio-fijo", () => dib.renderizarPodio(datosPodio(avatar)), "png"],
        ["podio-animado", () => dib.generarGifPodio(datosPodio(avatar), { bucle: false, ancho: 700 }), "gif"],
        ["pase-fijo", () => dib.renderizarCaminoPase(datosPase()), "png"],
        ["pase-animado", () => dib.generarGifPase(datosPase(), { bucle: false, ancho: 700 }), "gif"],
    ]) {
        const { resultado: buf, ms, maxBloqueoMs } = await medir(tarea);
        const archivo = `${nombre}.${extension}`;
        fs.writeFileSync(path.join(outDir, archivo), buf);
        medidas1074.push({
            nombre,
            archivo,
            ms: Math.round(ms),
            bytes: buf.length,
            kb: Number((buf.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${archivo}: ${Math.round(ms)} ms, ${(buf.length / 1024).toFixed(1)} KB`);
    }
    fs.writeFileSync(path.join(outDir, "medidas-1074.json"), JSON.stringify(medidas1074, null, 2), "utf8");

    // 🏆 Flechas del podio (#694): sube, igual, baja y nuevo, con su animación.
    const podioCambios = {
        titulo: "XP DEL MES",
        primero: { nombre: "Gnomo", valor: "12.480 XP", avatar, cambio: { tipo: "sube", n: 2 } },
        segundo: { nombre: "Trasgo", valor: "8.920 XP", avatar, cambio: { tipo: "igual" } },
        tercero: { nombre: "Hada", valor: "7.310 XP", avatar, cambio: { tipo: "baja", n: 1 } },
    };
    const podioNuevo = {
        titulo: "APOSTADORES",
        primero: { nombre: "Orco", valor: "+1.200", avatar, cambio: { tipo: "nuevo" } },
        segundo: { nombre: "Duende", valor: "+800", avatar, cambio: { tipo: "sube", n: 3 } },
        tercero: { nombre: "Elfo", valor: "+200", avatar, cambio: { tipo: "baja", n: 2 } },
    };
    const medidas694 = [];
    for (const [nombreArchivo, tarea] of [
        ["podio-cambios.png", () => dib.renderizarPodio(podioCambios)],
        ["podio-cambios-nuevo.png", () => dib.renderizarPodio(podioNuevo)],
        ["podio-cambios-final.png", () => dib.renderizarFotograma("podio", podioCambios, 1900)],
    ]) {
        const { resultado: png, ms, maxBloqueoMs } = await medir(tarea);
        fs.writeFileSync(path.join(outDir, nombreArchivo), png);
        medidas694.push({
            nombre: nombreArchivo.replace(/\.png$/, ""),
            archivo: nombreArchivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${nombreArchivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    const {
        resultado: gifPodioCambios,
        ms: msGifCambios,
        maxBloqueoMs: maxGifCambios,
    } = await medir(() => dib.generarGifPodio(podioCambios, { bucle: false, ancho: 700 }));
    fs.writeFileSync(path.join(outDir, "animacion-podio-cambios.gif"), gifPodioCambios);
    medidas694.push({
        nombre: "podio-cambios-animado",
        archivo: "animacion-podio-cambios.gif",
        ms: Math.round(msGifCambios),
        bytes: gifPodioCambios.length,
        kb: Math.round(gifPodioCambios.length / 1024),
        maxBloqueoMs: maxGifCambios,
    });
    console.log(`animacion-podio-cambios.gif: ${Math.round(msGifCambios)} ms, ${(gifPodioCambios.length / 1024).toFixed(1)} KB`);
    fs.writeFileSync(path.join(outDir, "medidas-694.json"), JSON.stringify(medidas694, null, 2), "utf8");

    // 📊 Casos límite y medidas de las imágenes de #1075 (economía, logros y movimientos).
    const { madridDateStr } = require("../src/systems/xp/rachas");
    const { sumarDias } = require("../src/core/zonaMadrid");
    const hoyMuestra = madridDateStr(new Date());
    const fechasMov = Array.from({ length: 30 }, (_, i) => sumarDias(hoyMuestra, -(29 - i)));
    const valoresMov = [
        42000, 42600, 42500, 43400, 43200, 44600, 44100, 43900, 45700, 46400, 45900, 46800, 45000, 45500, 46200, 47600, 48300, 47800, 49200,
        48700, 49600, 49300, 50900, 51400, 50700, 52100, 52800, 53700, 54900, 60400,
    ].slice(0, 30);
    const economiaDatos = { nombre: "DuendeDePrueba", efectivo: 12300, banco: 48200, negocios: 25000, cripto: 9500 };
    const logrosDatos = {
        completados: 41,
        total: 96,
        items: [
            { nombre: "Madrugador", completado: true },
            { nombre: "Cinéfilo", completado: true },
            { nombre: "Racha de 30", completado: true },
            { nombre: "Tahúr", progreso: 70, objetivo: 100 },
            { nombre: "Charlatán", progreso: 45, objetivo: 100 },
            { nombre: "???", secreto: true },
        ],
    };
    const movimientosDatos = {
        puntos: fechasMov.map((dia, i) => ({ dia, total: valoresMov[i] })),
        neto: valoresMov.at(-1) - valoresMov[0],
    };
    const movimientosPocos = {
        puntos: fechasMov.slice(-3).map((dia, i) => ({ dia, total: [50000, 50600, 51200][i] })),
        neto: 1200,
    };
    const movimientosCero = {
        puntos: fechasMov.slice(-2).map((dia) => ({ dia, total: 0 })),
        neto: 0,
    };
    const movimientosNeg = {
        puntos: fechasMov.slice(-3).map((dia, i) => ({ dia, total: [100, -150, -500][i] })),
        neto: -600,
    };
    const logrosMuchos = {
        completados: 1234,
        total: 9999,
        items: [
            { nombre: "Un logro con un nombre larguísimo que no cabe ni de lejos ✨ 中文", completado: true },
            { nombre: "🎯 Otro nombre muy largo para la medalla pendiente", progreso: 70, objetivo: 100 },
            { nombre: "🐉 Emojis por todas partes 🔥", completado: true },
            { nombre: "???", secreto: true },
            { nombre: "Exceso al 150 %", progreso: 150, objetivo: 100 },
            { nombre: "Sin objetivo", progreso: 10, objetivo: 0 },
        ],
    };
    const limites1075 = [
        ["economia-grafico.png", () => dib.renderizarEconomia(economiaDatos), "economia"],
        ["economia-grafico-ajeno.png", () => dib.renderizarEconomia({ ...economiaDatos, propio: false }), "economia"],
        [
            "economia-caso-cero.png",
            () => dib.renderizarEconomia({ nombre: "Cero", efectivo: 0, banco: 0, negocios: 0, cripto: 0 }),
            "economia",
        ],
        [
            "economia-caso-negativo.png",
            () => dib.renderizarEconomia({ nombre: "Negativo", efectivo: -500, banco: -100, negocios: -20, cripto: -30 }),
            "economia",
        ],
        [
            "economia-nombre-largo.png",
            () =>
                dib.renderizarEconomia({
                    ...economiaDatos,
                    nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文 que no cabe en el gráfico",
                }),
            "economia",
        ],
        ["logros-medallas.png", () => dib.renderizarLogros(logrosDatos), "logros"],
        ["logros-caso-muchos-nombres-largos.png", () => dib.renderizarLogros(logrosMuchos), "logros"],
        ["movimientos-linea.png", () => dib.renderizarMovimientos(movimientosDatos), "movimientos"],
        ["movimientos-linea-ajena.png", () => dib.renderizarMovimientos({ ...movimientosDatos, propio: false }), "movimientos"],
        ["movimientos-sin-linea-ajena.png", () => dib.renderizarMovimientos({ puntos: [], propio: false }), "movimientos"],
        ["movimientos-pocos-dias.png", () => dib.renderizarMovimientos(movimientosPocos), "movimientos"],
        ["movimientos-caso-cero.png", () => dib.renderizarMovimientos(movimientosCero), "movimientos"],
        ["movimientos-caso-negativo.png", () => dib.renderizarMovimientos(movimientosNeg), "movimientos"],
    ];
    const medidas1075 = [];
    for (const [nombreArchivo, tarea, tipo] of limites1075) {
        const { resultado: png, ms, maxBloqueoMs } = await medir(tarea);
        fs.writeFileSync(path.join(outDir, nombreArchivo), png);
        medidas1075.push({
            nombre: nombreArchivo.replace(/\.png$/, ""),
            tipo,
            archivo: nombreArchivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${nombreArchivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    fs.writeFileSync(path.join(outDir, "medidas-1075.json"), JSON.stringify(medidas1075, null, 2), "utf8");

    // 📊 Casos límite y medidas de las imágenes de #1077 (recompensas, comparar, Plex y vista previa de vitrina).
    const rangos1077 = [
        [2, "BRONCE"],
        [10, "PLATA"],
        [15, "ORO"],
        [20, "PLATINO"],
        [30, "DIAMANTE"],
        [40, "MASTER"],
        [50, "GRANDMASTER"],
        [60, "PERRO"],
        [70, "MAMUT"],
    ];
    const rangosBase = rangos1077.map(([nivel, title]) => ({ nivel, title }));
    const rangosMuchos = Array.from({ length: 12 }, (_, i) => ({
        nivel: 2 + i * 6,
        title: i % 2 ? `RANGO ${i + 1}` : `RANGO LARGO ${i + 1}`,
    }));
    const compararDatos = {
        a: { nombre: "DuendeDePrueba", avatar, nivel: 27, xpMes: 6870, logros: 41, racha: 12, voz: 214 * 3600 },
        b: { nombre: "Gnomo", avatar: null, nivel: 31, xpMes: 12480, logros: 38, racha: 4, voz: 160 * 3600 },
    };
    const plexDatos = {
        nombre: "DuendeDePrueba",
        horas: 642,
        peliculas: 118,
        series: 37,
        propio: true,
        idiomas: [
            { audio: "es", nombre: "Castellano", pct: 55 },
            { audio: "en", nombre: "Inglés", pct: 30 },
            { audio: "ja", nombre: "Japonés", pct: 15 },
        ],
    };
    const plexCinco = {
        nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文",
        horas: 12345,
        peliculas: 9876,
        series: 543,
        propio: false,
        idiomas: [
            { audio: "es", nombre: "Castellano", pct: 40 },
            { audio: "lat", nombre: "Latino", pct: 10 },
            { audio: "en", nombre: "Inglés", pct: 30 },
            { audio: "ja", nombre: "Japonés", pct: 15 },
            { audio: "otro", nombre: "Otros", pct: 5 },
        ],
    };
    const vitrinaDatos = {
        nombre: "DuendeDePrueba",
        colorNombre: "#ff6fb5",
        colorTexto: "Rosa",
        vitrina: ["Madrugador", "Cinéfilo"],
        avatar,
    };
    const limites1077 = [
        [
            "recompensas-escalera.png",
            () => dib.renderizarRecompensas({ nombre: "DuendeDePrueba", nivel: 27, propio: true, rangos: rangosBase, avatar }),
            "recompensas",
        ],
        [
            "recompensas-escalera-ajena.png",
            () => dib.renderizarRecompensas({ nombre: "Gnomo", nivel: 12, propio: false, rangos: rangosBase }),
            "recompensas",
        ],
        [
            "recompensas-caso-un-rango.png",
            () => dib.renderizarRecompensas({ nombre: "Duende", nivel: 5, rangos: [{ nivel: 5, title: "ÚNICO RANGO" }], avatar }),
            "recompensas",
        ],
        ["recompensas-caso-sin-rangos.png", () => dib.renderizarRecompensas({ nombre: "Duende", nivel: 0, rangos: [] }), "recompensas"],
        [
            "recompensas-caso-muchos-rangos.png",
            () => dib.renderizarRecompensas({ nombre: "DuendeDePrueba", nivel: 32, rangos: rangosMuchos, avatar }),
            "recompensas",
        ],
        [
            "recompensas-nombre-largo-sin-avatar.png",
            () => dib.renderizarRecompensas({ nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文", nivel: 20, rangos: rangosBase }),
            "recompensas",
        ],
        ["comparar-dos-personas.png", () => dib.renderizarComparar(compararDatos), "comparar"],
        [
            "comparar-caso-sin-avatares.png",
            () =>
                dib.renderizarComparar({
                    a: { nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文", nivel: 5, xpMes: 0, logros: 0, racha: 0, voz: 0 },
                    b: { nombre: "Otro nombre también bastante largo", nivel: 5, xpMes: 0, logros: 0, racha: 0, voz: 0 },
                }),
            "comparar",
        ],
        [
            "comparar-caso-cifras-grandes.png",
            () =>
                dib.renderizarComparar({
                    a: { ...compararDatos.a, nivel: 129, xpMes: 12345678, logros: 1234, voz: 98765 * 3600 },
                    b: compararDatos.b,
                }),
            "comparar",
        ],
        ["plex-resumen.png", () => dib.renderizarPlex(plexDatos), "plex"],
        ["plex-resumen-ajeno.png", () => dib.renderizarPlex({ ...plexDatos, nombre: "Gnomo", propio: false }), "plex"],
        [
            "plex-caso-sin-idiomas.png",
            () => dib.renderizarPlex({ nombre: "Duende", horas: 0, peliculas: 0, series: 0, idiomas: [], propio: true }),
            "plex",
        ],
        ["plex-caso-cinco-idiomas.png", () => dib.renderizarPlex(plexCinco), "plex"],
        ["vitrina-vista-previa.png", () => dib.renderizarVitrina(vitrinaDatos), "vitrina"],
        [
            "vitrina-caso-vacia.png",
            () => dib.renderizarVitrina({ nombre: "DuendeDePrueba", colorNombre: null, colorTexto: "sin color", vitrina: [], avatar }),
            "vitrina",
        ],
        [
            "vitrina-caso-nombres-largos.png",
            () =>
                dib.renderizarVitrina({
                    nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文",
                    colorNombre: "#ff6fb5",
                    colorTexto: "Rosa",
                    vitrina: ["Un logro con un nombre larguísimo ✨", "Otro logro todavía más largo 中文", "Racha de 30"],
                }),
            "vitrina",
        ],
    ];
    const medidas1077 = [];
    for (const [nombreArchivo, tarea, tipo] of limites1077) {
        const { resultado: png, ms, maxBloqueoMs } = await medir(tarea);
        fs.writeFileSync(path.join(outDir, nombreArchivo), png);
        medidas1077.push({
            nombre: nombreArchivo.replace(/\.png$/, ""),
            tipo,
            archivo: nombreArchivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${nombreArchivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    fs.writeFileSync(path.join(outDir, "medidas-1077.json"), JSON.stringify(medidas1077, null, 2), "utf8");

    // 📊 Casos y medidas de los récords personales de #995 (completos, sin fechas, sin datos, parciales y ajenos).
    const recordsCompletos = {
        nombre: "DuendeDePrueba",
        propio: true,
        xp: { valor: 1240, dia: "2026-12-03", desde: null },
        voz: { segundos: 34200, dia: "2026-10-18", desde: null },
        racha: { dias: 34, dia: "2026-08-12", desde: null },
    };
    const recordsSinFechas = {
        nombre: "DuendeDePrueba",
        propio: true,
        xp: { valor: 500, dia: null, desde: null },
        voz: { segundos: 3600, dia: null, desde: null },
        racha: { dias: 12, dia: null, desde: null },
    };
    const recordsSinDatos = { nombre: "Duende sin récords", propio: true };
    const recordsParcial = {
        nombre: "DuendeDePrueba",
        propio: true,
        xp: { valor: 900, dia: "2026-12-03", desde: "2026-10-28" },
        voz: { segundos: 7200, dia: "2026-12-01", desde: "2026-11-05" },
        racha: { dias: 9, dia: "2026-12-02", desde: null },
    };
    const recordsAjeno = {
        nombre: "Un nombre larguísimo con emojis 🐉✨ y 中文",
        propio: false,
        xp: { valor: 123456, dia: "2026-12-03", desde: "2026-10-28" },
        voz: { segundos: 98760, dia: "2026-10-18", desde: null },
        racha: { dias: 7, dia: null, desde: null },
    };
    const limites995 = [
        ["records-completos.png", () => dib.renderizarRecords(recordsCompletos)],
        ["records-sin-fechas.png", () => dib.renderizarRecords(recordsSinFechas)],
        ["records-sin-datos.png", () => dib.renderizarRecords(recordsSinDatos)],
        ["records-parcial.png", () => dib.renderizarRecords(recordsParcial)],
        ["records-ajeno-nombre-largo.png", () => dib.renderizarRecords(recordsAjeno)],
    ];
    const medidas995 = [];
    for (const [nombreArchivo, tarea] of limites995) {
        const { resultado: png, ms, maxBloqueoMs } = await medir(tarea);
        fs.writeFileSync(path.join(outDir, nombreArchivo), png);
        medidas995.push({
            nombre: nombreArchivo.replace(/\.png$/, ""),
            archivo: nombreArchivo,
            ms: Math.round(ms),
            bytes: png.length,
            kb: Number((png.length / 1024).toFixed(1)),
            maxBloqueoMs,
        });
        console.log(`${nombreArchivo}: ${Math.round(ms)} ms, ${(png.length / 1024).toFixed(1)} KB`);
    }
    fs.writeFileSync(path.join(outDir, "medidas-995.json"), JSON.stringify(medidas995, null, 2), "utf8");

    const paneles = await generarMuestrasPaneles(outDir, { avatar });
    console.log(`Muestras de pantallas de /perfil (${paneles.length} PNG + HTML) en ${outDir}`);
    console.log(`Muestras guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
