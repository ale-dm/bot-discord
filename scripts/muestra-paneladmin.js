// 📸 Muestras reales del panel admin en Components V2 (#1343, #1344, #1346 y #1347): portada con su cabecera
// dibujada, las cuatro pantallas intermedias y el banco entero (portada, prompts, confirmaciones, resultados,
// cancelación, búsqueda, errores e historial global), una sección (catálogo y Config Global),
// una confirmación, el resultado de una acción, Estadísticas con su gráfica y los casos largos paginados (primera y
// última página): ficha de perfil lleno, ACL con 100 reglas, Plex con 40 vínculos, impuestos con 100 reglas y
// pronunciación con 50 entradas. Además saca las cabeceras dibujadas por sección de la base visual (#1345), con
// su caso de servidor sin nombre y con nombre muy largo. Todo sale de los payloads reales de los manejadores de
// /paneladmin (con su adaptador V2), con datos inventados y BD en memoria, sin Discord. HTML autocontenido y PNG.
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
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const impuestos = require("../src/systems/impuestos");
const vozDiccionario = require("../src/systems/vozDiccionario");
const xp = require("../src/systems/xpSystem");
const panelStats = require("../src/adminPanel/estadisticas");
const dibujoAdmin = require("../src/adminPanel/dibujo");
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

function siguientePagina(payload) {
    const datos = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
    const buscar = (nodo) => {
        if (!nodo || typeof nodo !== "object") return null;
        if (nodo.type === 2 && nodo.label === "▶" && !nodo.disabled) return nodo.custom_id;
        for (const hijo of Array.isArray(nodo.components) ? nodo.components : []) {
            const encontrado = buscar(hijo);
            if (encontrado) return encontrado;
        }
        if (nodo.accessory) return buscar(nodo.accessory);
        return null;
    };
    for (const hijo of Array.isArray(datos.components) ? datos.components : []) {
        const encontrado = buscar(hijo);
        if (encontrado) return encontrado;
    }
    return null;
}

async function seguirPantalla(primerId, extra = {}) {
    const paginas = [];
    let id = primerId;
    for (let i = 0; i < 60 && id; i++) {
        const it = interaccion({ customId: id, ...extra });
        await paneladmin.handleButton(it.client, it);
        const payload = ultimo(it.update);
        paginas.push(payload);
        id = siguientePagina(payload);
    }
    return paginas;
}

async function guardarExtremos(archivo, nombre, paginas) {
    await guardarPantalla(`${archivo}-p1`, `${nombre} · primera página`, paginas[0]);
    await guardarPantalla(`${archivo}-ultima`, `${nombre} · última página (${paginas.length})`, paginas.at(-1));
}

// 🎨 Cabeceras dibujadas por sección (PNG tal cual sale del código real) y sus casos raros.
async function guardarCabeceras() {
    let numero = 13;
    for (const seccion of Object.keys(dibujoAdmin.CABECERAS)) {
        const png = await dibujoAdmin.renderizarCabecera({ seccion, gremio: "Bosque Encantado" });
        const archivo = `${String(numero++).padStart(2, "0")}-cabecera-${seccion}.png`;
        fs.writeFileSync(path.join(outDir, archivo), png);
        console.log(archivo);
    }
    const sinNombre = await dibujoAdmin.renderizarCabecera({ seccion: "config", gremio: "" });
    fs.writeFileSync(path.join(outDir, `${String(numero++).padStart(2, "0")}-cabecera-sin-nombre.png`), sinNombre);
    const nombreLargo = await dibujoAdmin.renderizarCabecera({ seccion: "banco", gremio: "Servidor con un nombre larguísimo ".repeat(12) });
    fs.writeFileSync(path.join(outDir, `${String(numero++).padStart(2, "0")}-cabecera-nombre-largo.png`), nombreLargo);
    console.log("cabeceras · sin nombre y nombre largo");
}

function prepararDatos() {
    // 👤 Personas del banco y movimientos para el historial.
    db.prepare("INSERT OR IGNORE INTO banco (userId, saldo, enMano, negro) VALUES (?, 1200, 350, 40)").run(VICTIMA);
    const movimiento = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'casino')");
    for (let i = 0; i < 6; i++) {
        movimiento.run(VICTIMA, new Date(Date.now() - i * 3600 * 1000).toISOString(), `Apuesta en la ruleta #${i + 1}`, i % 2 ? 120 : -50);
    }

    // 📈 Niveles: recompensas y un canal ignorado; 📣 Comunidad, 🎬 Plex y 🔊 Sonidos con algunos datos.
    xp.setReward(G, 5, "123456789012345678", "Aprendiz");
    xp.setReward(G, 10, "223456789012345678", "Veterano");
    xp.addIgnoredChannel(G, "323456789012345678", "general");
    db.prepare("INSERT INTO sugerencias (guildId, userId, texto, creada_en) VALUES (?, ?, ?, ?)").run(
        G,
        VICTIMA,
        "Una idea para el servidor",
        Date.now(),
    );
    plexLinks.setLink(G, "111111111111111111", "plex-1", "AnaPlex");
    plexLinks.setLink(G, "222222222222222222", "plex-2", "LuisPlex");
    const canalPermitido = db.prepare("INSERT INTO plex_allowed_channels (guildId, channelId, channelName) VALUES (?, ?, ?)");
    canalPermitido.run(G, "canal-1", "general");
    canalPermitido.run(G, "canal-2", "cine");
    const sonido = db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, ?, ?)");
    for (const nombre of ["Risa", "Tambor", "Campana"]) sonido.run(G, nombre, `${nombre}.mp3`, ADMIN, Date.now());
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte) VALUES ('muestra-m1', 'Local', 'Visitante', ?, 'abierto', 'laliga')",
    ).run(new Date(Date.now() + 3600 * 1000).toISOString());
    db.prepare(
        "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, 'muestra-m1', 'home', 100, 2.1, 0)",
    ).run(VICTIMA);
    db.prepare(
        "INSERT INTO quinielas (deporte, jornada, estado, creador_id, creada_en) VALUES ('laliga', 'Jornada de muestra', 'abierta', ?, ?)",
    ).run(ADMIN, new Date().toISOString());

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

function prepararCasosLargos() {
    // 🔐 ACL con 100 reglas.
    for (let i = 0; i < 100; i++) {
        guildSettings.setCommandAcl(G, `cmd${String(i).padStart(3, "0")}`, {
            enabled: i % 2 === 0,
            allowedChannels: i % 3 ? ["123456789012345678", "223456789012345678"] : [],
            allowedRoles: i % 2 ? ["323456789012345678"] : [],
        });
    }
    // 🎬 Plex con 40 vínculos de nombre largo.
    for (let i = 0; i < 40; i++) {
        plexLinks.setLink(
            G,
            String(300000000000000000n + BigInt(i)),
            String(i + 1),
            (`PlexUser ${String(i).padStart(2, "0")} ` + "x".repeat(60)).slice(0, 90),
        );
    }
    // 🏛️ Impuestos con 100 reglas.
    impuestos.asegurarReglaPorDefecto(G);
    for (let i = 0; i < 99; i++) {
        impuestos.anadirRegla(G, { base: i % 2 ? "compra" : "ingreso", porcentaje: (i % 90) + 1, destino: i % 3 ? "bote" : "sumidero" });
    }
    // 🗣️ Pronunciación con 50 entradas de los textos más largos que caben.
    for (let i = 0; i < 50; i++) {
        const escrito = `${String(i).padStart(2, "0")}${"e".repeat(48)}`.slice(0, vozDiccionario.MAX_ESCRITO);
        const pronunciado = `${"p".repeat(95)}${String(i).padStart(5, "0")}`.slice(0, vozDiccionario.MAX_PRONUNCIADO);
        const r = vozDiccionario.guardar(G, { escrito, pronunciado });
        if (!r.ok) throw new Error(`No se pudo guardar la entrada ${i} del diccionario: ${r.motivo}`);
    }
}

async function guardarBanco() {
    const panel = (customId, extra = {}) => interaccion({ customId, ...extra });
    const guardar = (archivo, nombre, payload) => guardarPantalla(archivo, nombre, payload);

    for (const [archivo, nombre, id] of [
        ["01b2-banco-modificar-prompt", "Panel admin · Banco: elegir usuario para modificar saldo", "paneladmin_bank_modificar"],
        ["01b3-banco-borrar-prompt", "Panel admin · Banco: elegir usuario para borrar historial", "paneladmin_bank_borrarhistorial"],
    ]) {
        const it = panel(id);
        await paneladmin.handleButton(it.client, it);
        await guardar(archivo, nombre, ultimo(it.editReply));
    }

    const historial = panel("paneladmin_bank_historialglobal");
    await paneladmin.handleButton(historial.client, historial);
    await guardar("01b4-banco-historial-global", "Panel admin · Banco: historial global", ultimo(historial.editReply));

    const economia = panel("paneladmin_cfg_economia");
    await paneladmin.handleButton(economia.client, economia);
    await guardar("01b5-banco-economia-deposito", "Panel admin · Economía y depósito", ultimo(economia.update));

    const buscar = panel("paneladmin_bank_buscarusuario_modal", {
        fields: { getSelectedUsers: () => new Map([[VICTIMA, {}]]) },
    });
    buscar.guild.members.fetch = async () => ({ id: VICTIMA, user: { tag: "victima#1", username: "victima" } });
    await paneladmin.handleModal(buscar.client, buscar);
    await guardar("05d-banco-buscar-usuario", "Panel admin · Banco: búsqueda de usuario", ultimo(buscar.editReply));

    const sinCuenta = panel("paneladmin_bank_buscarusuario_modal", {
        fields: { getSelectedUsers: () => new Map([["111111111111111111", {}]]) },
    });
    sinCuenta.guild.members.fetch = async () => ({ id: "111111111111111111", user: { tag: "nadie#1", username: "nadie" } });
    await paneladmin.handleModal(sinCuenta.client, sinCuenta);
    await guardar("05e-banco-buscar-sin-cuenta", "Panel admin · Banco: usuario sin cuenta", ultimo(sinCuenta.editReply));

    const noEncontrado = panel("paneladmin_bank_buscarusuario_modal", {
        fields: { getSelectedUsers: () => new Map([["222222222222222222", {}]]) },
    });
    noEncontrado.guild.members.fetch = async () => null;
    await paneladmin.handleModal(noEncontrado.client, noEncontrado);
    await guardar("05f-banco-buscar-no-encontrado", "Panel admin · Banco: usuario no encontrado", ultimo(noEncontrado.editReply));

    const confirmar = panel("paneladmin_bank_resetear_select", { values: [VICTIMA] });
    await paneladmin.handleUserSelect(confirmar.client, confirmar);
    await guardar("04-confirmacion-banco", "Panel admin · Confirmar reseteo de saldo", ultimo(confirmar.editReply));

    const confirmarBorrar = panel("paneladmin_bank_borrarhistorial_select", { values: [VICTIMA] });
    await paneladmin.handleUserSelect(confirmarBorrar.client, confirmarBorrar);
    await guardar("04b-confirmacion-banco-borrar", "Panel admin · Confirmar borrado de historial", ultimo(confirmarBorrar.editReply));

    const cancelar = panel("paneladmin_cancel");
    await paneladmin.handleButton(cancelar.client, cancelar);
    await guardar("05c-banco-cancelada", "Panel admin · Banco: acción cancelada", ultimo(cancelar.editReply));

    const resultado = panel(`paneladmin_bank_confirm_reset_${VICTIMA}`);
    await paneladmin.handleButton(resultado.client, resultado);
    await guardar("05-resultado-banco", "Panel admin · Usuario reseteado", ultimo(resultado.editReply));

    const borrado = panel(`paneladmin_bank_confirm_borrar_${VICTIMA}`);
    await paneladmin.handleButton(borrado.client, borrado);
    await guardar("05b-resultado-banco-borrar", "Panel admin · Historial borrado", ultimo(borrado.editReply));

    const saldo = (cantidad, tipo) =>
        panel(`paneladmin_bank_modificar_modal_${VICTIMA}`, {
            fields: {
                getTextInputValue: (c) => (c === "cantidad" ? String(cantidad) : tipo),
                getStringSelectValues: () => [tipo],
            },
        });
    const saldoOk = saldo("250", "efectivo");
    await paneladmin.handleModal(saldoOk.client, saldoOk);
    await guardar("05g-banco-saldo-ok", "Panel admin · Banco: saldo actualizado", ultimo(saldoOk.editReply));

    const tipoMalo = saldo("250", "tarjeta");
    await paneladmin.handleModal(tipoMalo.client, tipoMalo);
    await guardar("05h-banco-saldo-tipo-invalido", "Panel admin · Banco: destino inválido", ultimo(tipoMalo.editReply));

    const cantidadMala = saldo("muchas", "efectivo");
    await paneladmin.handleModal(cantidadMala.client, cantidadMala);
    await guardar("05i-banco-saldo-cantidad-invalida", "Panel admin · Banco: cantidad no numérica", ultimo(cantidadMala.editReply));
}

async function main() {
    panelStats.opciones.ahora = () => AHORA;
    prepararDatos();

    const portada = interaccion({ customId: "", isButton: () => false });
    await paneladmin.run(portada.client, portada);
    await guardarPantalla("01-portada", "Panel admin · portada", ultimo(portada.editReply));

    const intermedias = [
        ["01b-banco", "Panel admin · Banco y economía", "paneladmin_bank_home"],
        ["01c-niveles-pase", "Panel admin · Niveles y pase", "paneladmin_niveles_pase_home"],
        ["01d-plex-seerr-comunidad", "Panel admin · Plex, Seerr y comunidad", "paneladmin_media_home"],
        ["01e-sistema-sonidos", "Panel admin · Sistema y sonidos", "paneladmin_sistema_home"],
    ];
    for (const [archivo, nombre, id] of intermedias) {
        const it = interaccion({ customId: id });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply));
    }

    const catalogo = interaccion({ customId: "paneladmin_cat_home" });
    await paneladmin.handleButton(catalogo.client, catalogo);
    await guardarPantalla("02-catalogo", "Panel admin · Catálogo de objetos", ultimo(catalogo.update));

    const config = interaccion({ customId: "paneladmin_cfg_home" });
    await paneladmin.handleButton(config.client, config);
    await guardarPantalla("03-config-global", "Panel admin · Configuración Global", ultimo(config.update));

    await guardarBanco();

    const stats = interaccion({ customId: "paneladmin_stats_home" });
    await paneladmin.handleButton(stats.client, stats);
    await guardarPantalla("06-estadisticas", "Panel admin · Estadísticas con gráfica", ultimo(stats.editReply));

    const perfil = perfilLargo();
    const paginasPerfil = await seguirPantalla(`paneladmin_perfiles_volver_${perfil.id}`);
    await guardarExtremos("07-perfil-largo", "Panel admin · Perfil del Duende lleno", paginasPerfil);

    prepararCasosLargos();
    await guardarExtremos("08-acl-100", "Panel admin · ACL con 100 reglas", await seguirPantalla("paneladmin_cfg_acl"));
    await guardarExtremos("09-plex-40", "Panel admin · Plex con 40 vínculos", await seguirPantalla("paneladmin_plex_home"));
    await guardarExtremos("10-impuestos-100", "Panel admin · Impuestos con 100 reglas", await seguirPantalla("paneladmin_impuestos_home"));
    await guardarExtremos(
        "11-diccionario",
        "Panel admin · Pronunciación con 50 entradas",
        await seguirPantalla("paneladmin_cfg_duende_dicc"),
    );
    await guardarExtremos(
        "12-diccionario-select",
        "Panel admin · Pronunciación: elegir entrada",
        await seguirPantalla("paneladmin_cfg_duende_dicc_edit"),
    );
    await guardarCabeceras();
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
