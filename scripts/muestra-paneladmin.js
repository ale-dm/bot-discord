// 📸 Muestras reales del panel admin en Components V2 (#1343): portada, una sección (catálogo y Config Global), una
// confirmación, el resultado de una acción, Estadísticas con su gráfica y un caso largo que el adaptador recorta.
// Todo sale de los payloads reales de los manejadores de /paneladmin (con su adaptador V2), con datos inventados y BD
// en memoria, sin Discord. HTML autocontenido y PNG de cada pantalla.
// Uso: node scripts/muestra-paneladmin.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir } = require("./muestrasComun");

const outDir = prepararOutDir(process.argv[2], "muestra-paneladmin.js");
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
const db = require("../src/core/db");
const estadisticasSistema = require("../src/systems/estadisticas");
const perfiles = require("../src/systems/duende/perfiles");
const panelStats = require("../src/adminPanel/estadisticas");
const paneladmin = require("../src/commands/admin/paneladmin");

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

const G = "g-muestra-paneladmin";
const ADMIN = "123456789012345678";
const VICTIMA = "987654321098765432";
const DIA = 24 * 60 * 60 * 1000;
// Sábado 24/10/2026 a las 12:00 en Madrid.
const AHORA = Date.parse("2026-10-24T10:00:00.000Z");

function mockFn(impl = async () => {}) {
    const fn = async (...args) => {
        fn.calls.push(args);
        return impl(...args);
    };
    fn.calls = [];
    return fn;
}

function interaccion(extra = {}) {
    return {
        customId: "paneladmin_home",
        guildId: G,
        guild: {
            id: G,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        user: { id: ADMIN, username: "admin", tag: "admin#1" },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map([
                ["paneladmin", {}],
                ["perfil", {}],
                ["tienda", {}],
                ["casino", {}],
                ["apuestas", {}],
            ]),
            guilds: { cache: new Map() },
        },
        isFromMessage: () => true,
        reply: mockFn(),
        update: mockFn(),
        showModal: mockFn(),
        deferUpdate: mockFn(),
        deferReply: mockFn(),
        editReply: mockFn(),
        followUp: mockFn(),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock.calls.at(-1)[0];

async function guardarPantalla(archivo, nombre, payload) {
    fs.writeFileSync(path.join(outDir, `${archivo}.html`), htmlDe(payload, nombre, { emojis: true }), "utf8");
    const png = Buffer.from((await renderAsync(svgDe(payload, { emojis: true }), FUENTES)).asPng());
    fs.writeFileSync(path.join(outDir, `${archivo}.png`), png);
    console.log(`${archivo}.html · ${archivo}.png`);
}

function prepararDatos() {
    // 👤 Personas del banco y movimientos para el historial.
    db.prepare("INSERT OR IGNORE INTO banco (userId, saldo, enMano, negro) VALUES (?, 1200, 350, 40)").run(VICTIMA);
    const movimiento = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'casino')");
    for (let i = 0; i < 6; i++) {
        movimiento.run(VICTIMA, new Date(AHORA - i * 3600 * 1000).toISOString(), `Apuesta en la ruleta #${i + 1}`, i % 2 ? 120 : -50);
    }

    // 🛒 Objetos del catálogo.
    const objeto = db.prepare(
        "INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, efecto) VALUES (?, ?, 'consumible', 'collectibles', ?, ?)",
    );
    const objetos = [
        ["Espada del Alba", "Acero forjado en el bosque.", "raro", "monedas:500"],
        ["Poción roja", "Cura heridas leves.", "común", "monedas:50"],
        ["Corona de musgo", "Un trofeo muy codiciado.", "épico", "antirrobo:30"],
        ["Mapa del bosque", "Lleva a un claro tranquilo.", "común", "mensaje:¡Has encontrado un claro!"],
        ["Amuleto de la suerte", "Dicen que trae suerte.", "raro", "trampa:3"],
        ["Linterna del gnomo", "Ilumina los rincones.", "común", "monedas:75"],
        ["Capa de viajero", "Abriga incluso en invierno.", "raro", "monedas:200"],
        ["Catalejo de bronce", "Para ver las estrellas.", "común", "mensaje:Ves una estrella fugaz"],
    ];
    for (const [nombre, descripcion, rareza, efecto] of objetos) objeto.run(nombre, descripcion, rareza, efecto);
    db.prepare("INSERT INTO tienda (objetoId, precio, stock, descuento) VALUES (1, 500, 5, 0)").run();

    // 📊 Estadísticas de los últimos 7 días para la gráfica.
    for (let i = 0; i < 7; i++) {
        estadisticasSistema.contar(G, "mensajes", 90 + i * 17, AHORA - i * DIA);
        estadisticasSistema.contar(G, "mensajes", 55 + i * 9, AHORA - i * DIA - 2 * DIA);
    }
}

function perfilLargo() {
    const perfil = perfiles.asegurarPerfil({ id: VICTIMA, username: "victima" }, "La Víctima");
    const descripcion = "Le gusta pasear por el bosque y contar historias largas a todo el que pasa. ".repeat(45).slice(0, 3000);
    const notas = Array.from({ length: 20 }, (_, i) => `Nota ${i + 1}: ${"recuerda lo que le contó al Duende ".repeat(5)}`.slice(0, 200));
    perfiles.actualizarPerfil(perfil.id, {
        nombre: perfil.name,
        username: perfil.username,
        discordId: VICTIMA,
        descripcion,
        notas,
    });
    return perfiles.perfilPorId(perfil.id);
}

async function main() {
    panelStats.opciones.ahora = () => AHORA;
    prepararDatos();

    const portada = interaccion({ customId: "", isButton: () => false });
    await paneladmin.run(portada.client, portada);
    await guardarPantalla("01-portada", "Panel admin · portada", ultimo(portada.reply));

    const catalogo = interaccion({ customId: "paneladmin_cat_home" });
    await paneladmin.handleButton(catalogo.client, catalogo);
    await guardarPantalla("02-catalogo", "Panel admin · Catálogo de objetos", ultimo(catalogo.update));

    const config = interaccion({ customId: "paneladmin_cfg_home" });
    await paneladmin.handleButton(config.client, config);
    await guardarPantalla("03-config-global", "Panel admin · Configuración Global", ultimo(config.update));

    const confirmar = interaccion({ customId: "paneladmin_bank_resetear_select", values: [VICTIMA] });
    await paneladmin.handleUserSelect(confirmar.client, confirmar);
    await guardarPantalla("04-confirmacion-banco", "Panel admin · Confirmar reseteo de saldo", ultimo(confirmar.reply));

    const resultado = interaccion({ customId: `paneladmin_bank_confirm_reset_${VICTIMA}` });
    await paneladmin.handleButton(resultado.client, resultado);
    await guardarPantalla("05-resultado-banco", "Panel admin · Usuario reseteado", ultimo(resultado.update));

    const stats = interaccion({ customId: "paneladmin_stats_home" });
    await paneladmin.handleButton(stats.client, stats);
    await guardarPantalla("06-estadisticas", "Panel admin · Estadísticas con gráfica", ultimo(stats.editReply));

    const perfil = perfilLargo();
    const largo = interaccion({ customId: `paneladmin_perfiles_volver_${perfil.id}` });
    await paneladmin.handleButton(largo.client, largo);
    await guardarPantalla("07-caso-largo", "Panel admin · Perfil del Duende largo (recortado por el adaptador)", ultimo(largo.update));
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
