// 📸 Muestras de /subastas en Components V2 (#1313, #1322, #1323): HTML autocontenido y PNG por pantalla, estado y
// formulario, sacados de los payloads reales de los paneles con datos inventados (BD en memoria, sin Discord). Uso:
//   node scripts/muestra-subastas.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir, esc, json, guardarAnimacion } = require("./muestrasComun");

const outDir = prepararOutDir(process.argv[2], "muestra-subastas.js");
fs.mkdirSync(outDir, { recursive: true });
process.env.DB_PATH = ":memory:";
process.env.LOG_DIR = path.join(outDir, "logs");
process.env.DATA_DIR = path.join(outDir, "data");
process.env.LOG_CONSOLE_LEVEL = "off";
process.env.LOG_LEVEL = "error";
fs.mkdirSync(process.env.LOG_DIR, { recursive: true });
fs.mkdirSync(process.env.DATA_DIR, { recursive: true });

const { renderAsync } = require("@resvg/resvg-js");
const { svgDe, htmlDe } = require("./muestra-perfil-paneles");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const dibujo = require("../src/paneles/tiendaDibujo");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const subastas = require("../src/systems/subastas");
const { inventarioDe } = require("../src/systems/objetos");
const {
    buildListaSubastas,
    pantallaSubastas,
    pantallaPortadaSubastas,
    pantallaInfoSubastas,
    pantallaSubasta,
    pantallaElegirObjeto,
    modalPuja,
    modalCrear,
} = require("../src/paneles/subastas");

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

const interaccionMuestra = {
    guild: { id: "g-muestra-subastas", name: "Bosque Encantado" },
    user: { id: "muestra-u" },
    member: { id: "muestra-u" },
};

async function payloadConImagen(payload) {
    const prep = await prepararImagen(interaccionMuestra, payload);
    if (prep.conImagen) return prep.payload;
    return prep.fallback ? prep.fallback() : payload;
}

async function guardarPantalla(archivo, nombre, payload) {
    fs.writeFileSync(path.join(outDir, `${archivo}.html`), htmlDe(payload, nombre, { emojis: true }), "utf8");
    const png = Buffer.from((await renderAsync(svgDe(payload, { emojis: true }), FUENTES)).asPng());
    fs.writeFileSync(path.join(outDir, `${archivo}.png`), png);
    console.log(`${archivo}.html · ${archivo}.png`);
}

const G = "g-muestra-subastas";
const HORA = 60 * 60 * 1000;
const AHORA = Date.now();
const USUARIO = "muestra-u";
const VENDEDOR = "muestra-vende";

const usuario = (id, efectivo = 50000) => {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, 25000, id);
    return id;
};
const objeto = (nombre, descripcion, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, rareza, imagen) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, descripcion, extra.tipo ?? "coleccionable", extra.rareza ?? null, extra.imagen ?? null).lastInsertRowid;
const dar = (userId, objetoId) =>
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(userId, objetoId);
const crear = (vendedor, objetoId, extra = {}) =>
    subastas.crear({ guildId: G, userId: vendedor, objetoId, precio: 100, incremento: 10, horas: 24, ...extra }, AHORA).subasta;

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
    usuario(USUARIO, 50000);
    usuario(VENDEDOR, 50000);
    usuario("muestra-otro", 50000);

    const espada = objeto("Espada del Alba", "Acero forjado en el bosque. +10 % de daño en retos.", {
        tipo: "arma",
        rareza: "raro",
    });
    const escudo = objeto("Escudo del robledal", "Madera dura y refuerzos de hierro.", { tipo: "armadura", rareza: "épico" });
    const corona = objeto("Corona de musgo", "Una corona antigua cubierta de musgo.", { tipo: "rol", rareza: "legendario" });
    const pociones = objeto("Lote de pociones x5", "Cinco pociones pequeñas de curación.", {
        tipo: "consumible",
        rareza: "común",
    });
    const mapa = objeto("Mapa del bosque", "Un mapa dibujado a mano con senderos secretos.", {
        tipo: "coleccionable",
        rareza: "raro",
    });

    for (const id of [espada, escudo, corona, pociones, mapa, espada]) dar(VENDEDOR, id);
    const s1 = crear(VENDEDOR, espada, { precio: 800, incremento: 50 });
    const s2 = crear(VENDEDOR, escudo, { precio: 300, incremento: 10 });
    const s3 = crear(VENDEDOR, corona, { precio: 3000, incremento: 100, horas: 48 });
    crear(VENDEDOR, pociones, { precio: 150, incremento: 10 });
    const s5 = crear(VENDEDOR, mapa, { precio: 200, incremento: 10, horas: 48 });
    dar("muestra-otro", espada);
    const s6 = crear("muestra-otro", espada, { precio: 400, incremento: 20 });

    subastas.pujar(s1.id, USUARIO, 1250, AHORA + 60 * 1000);
    subastas.pujar(s2.id, USUARIO, 300, AHORA + 2 * 60 * 1000);
    subastas.pujar(s3.id, "muestra-otro", 3000, AHORA + 3 * 60 * 1000);
    subastas.pujar(s6.id, USUARIO, 1250, AHORA + 4 * 60 * 1000);
    db.prepare("UPDATE subastas SET estado = 'cerrada', ganador = ?, precio_final = ?, comision = ? WHERE id = ?").run(
        USUARIO,
        1250,
        62,
        s6.id,
    );
    dar("muestra-otro", escudo);
    const s7 = crear("muestra-otro", escudo, { precio: 250, incremento: 10 });
    db.prepare("UPDATE subastas SET estado = 'desierta', cerrada_en = ? WHERE id = ?").run(AHORA, s7.id);
    dar("muestra-otro", corona);
    const s8 = crear("muestra-otro", corona, { precio: 500, incremento: 25 });
    subastas.cancelar(s8.id, "muestra-otro");
    db.prepare("UPDATE subastas SET creada = ?, cierra = ?, cierre_original = ? WHERE id = ?").run(
        AHORA - HORA,
        AHORA + 3 * HORA,
        AHORA + 3 * HORA,
        s1.id,
    );

    for (const nombre of ["Reliquia antigua", "Amuleto de la suerte", "Anillo de plata", "Libro prohibido"]) {
        dar(USUARIO, objeto(nombre, "Un objeto guardado en el inventario para subastar.", { tipo: "coleccionable" }));
    }

    const paginas = [
        ["00-portada-subastas", "Subastas · Índice de secciones", () => pantallaPortadaSubastas(USUARIO)],
        ["01-lista-abiertas", "Subastas · Lista de abiertas", () => pantallaSubastas(USUARIO, "activas")],
        [
            "01b-lista-abiertas-sin-imagen",
            "Subastas · Lista sin imagen (si falla el dibujo)",
            () => buildListaSubastas(USUARIO, "activas", 0, "", { sinDibujo: true }),
        ],
        ["02-mis-pujas", "Subastas · Mis pujas", () => pantallaSubastas(USUARIO, "pujas")],
        ["03-mis-subastas", "Subastas · Mis subastas", () => pantallaSubastas(VENDEDOR, "mias")],
        ["05-ficha-abierta", "Subastas · Ficha abierta", () => pantallaSubasta(USUARIO, s1.id)],
        ["06-ficha-propia", "Subastas · Ficha propia sin pujas", () => pantallaSubasta(VENDEDOR, s5.id)],
        [
            "07-ficha-pujado",
            "Subastas · Ficha con aviso de pujado",
            () => pantallaSubasta(USUARIO, s1.id, "💰 ¡Pujado! Vas ganando con **1250** 🪙."),
        ],
        ["08-ficha-error", "Subastas · Ficha con error", () => pantallaSubasta(USUARIO, s1.id, "❌ La puja mínima es de **1300** 🪙.")],
        ["09-ficha-cerrada", "Subastas · Ficha cerrada", () => pantallaSubasta(USUARIO, s6.id)],
        ["09b-ficha-desierta", "Subastas · Ficha desierta", () => pantallaSubasta(USUARIO, s7.id)],
        ["09c-ficha-cancelada", "Subastas · Ficha cancelada", () => pantallaSubasta(USUARIO, s8.id)],
        [
            "09d-ficha-sin-imagen",
            "Subastas · Ficha sin imagen (si falla el dibujo)",
            () => pantallaSubasta(USUARIO, s1.id, "", { sinDibujo: true }),
        ],
        ["10-elegir-objeto", "Subastas · Elegir objeto", () => pantallaElegirObjeto(subastas.subastables(inventarioDe(USUARIO)))],
        ["11-elegir-objeto-vacio", "Subastas · Elegir objeto vacío", () => pantallaElegirObjeto([])],
        ["15-info-subastas", "Subastas · Explicación de ℹ️ Info", () => pantallaInfoSubastas()],
    ];
    const datosCabecera = {
        titulo: "CASA DE SUBASTAS",
        detalle: "Objetos entre jugadores",
        gremio: "",
        icono: "subastas",
    };
    const pngCabecera = await dibujo.renderizarCabecera(datosCabecera);
    fs.writeFileSync(path.join(outDir, "00-cabecera-subastas.png"), pngCabecera);
    console.log("00-cabecera-subastas.png");
    const animacion = await guardarAnimacion(
        outDir,
        "animacion-lista-subastas",
        () => dibujo.generarGifCabecera(datosCabecera),
        (tiempoMs) => dibujo.renderizarCabecera(datosCabecera, { tiempoMs }),
        dibujo.BARRIDO_MS,
    );
    fs.writeFileSync(path.join(outDir, "medidas-animacion-subastas.json"), JSON.stringify(animacion, null, 2) + "\n");
    for (const [archivo, nombre, construir] of paginas) {
        await guardarPantalla(archivo, nombre, await payloadConImagen(await construir()));
    }

    const sAbierta = subastas.obtener(s1.id);
    fs.writeFileSync(path.join(outDir, "12-modal-pujar.html"), htmlModal(modalPuja(sAbierta), "Subastas · Formulario de puja"), "utf8");
    fs.writeFileSync(
        path.join(outDir, "13-modal-crear.html"),
        htmlModal(modalCrear({ id: 1, nombre: "Reliquia antigua" }), "Subastas · Formulario de crear subasta"),
        "utf8",
    );
    console.log("12-modal-pujar.html");
    console.log("13-modal-crear.html");

    // Caso largo: una página llena con nombres y descripciones largos.
    const largo = "Reliquia legendaria del bosque antiguo con un nombre larguísimo para comprobar los límites del mensaje ".repeat(3);
    let sLargo = null;
    for (let k = 0; k < 6; k++) {
        const obj = objeto(`${largo} ${k}`, `${largo}. ${largo}.`, { tipo: "coleccionable" });
        dar("muestra-largo", obj);
        const creada = crear("muestra-largo", obj, { precio: 123456, incremento: 9999 });
        if (creada && !sLargo) sLargo = creada;
    }
    const largoPayload = await payloadConImagen(
        pantallaSubastas("muestra-largo", "activas", 0, "❌ Un aviso de error largo para probar el recorte de V2."),
    );
    await guardarPantalla("14-lista-nombres-largos", "Subastas · Lista con nombres largos", largoPayload);
    await guardarPantalla(
        "14b-ficha-nombre-largo",
        "Subastas · Ficha con nombre y descripción largos",
        await payloadConImagen(pantallaSubasta("muestra-largo", sLargo.id)),
    );
    db.prepare("DELETE FROM subasta_pujas").run();
    db.prepare("DELETE FROM subastas").run();
    await guardarPantalla("04-lista-vacia", "Subastas · Lista vacía", await payloadConImagen(pantallaSubastas("muestra-vacio", "activas")));
    await guardarPantalla(
        "04b-lista-vacia-pujas",
        "Subastas · Mis pujas vacía",
        await payloadConImagen(pantallaSubastas("muestra-vacio", "pujas")),
    );
    console.log(`Guardadas en ${outDir}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
