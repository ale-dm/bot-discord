// 📸 Muestras reales del panel admin en Components V2 (#1343, #1344, #1346, #1347, #1348 y #1349): portada con su
// cabecera dibujada, las cuatro pantallas intermedias y el banco entero (portada, prompts, confirmaciones, resultados,
// cancelación, búsqueda, errores e historial global por filas), una sección (catálogo y Config Global),
// una confirmación, el resultado de una acción, Estadísticas con su gráfica y los casos largos paginados (primera y
// última página): ficha de perfil lleno, ACL con 100 reglas, Plex con 40 vínculos, impuestos con 100 reglas y
// pronunciación con 50 entradas. Saca también la auditoría por filas y las confirmaciones y resultados con vuelta
// de #1348 (XP, moderación, roles temporales, elecciones y torneo), las pantallas por filas de Economía y depósito y
// Más economía de #1349 (torneo en inscripción, en curso, terminado y sin canal, valores fuera de rango y cancelación) y
// las de Impuestos, patrimonio, meta y sueldos de #1350 (reglas con tramos y botón por fila, meta guardada, regla
// inexistente, página 2, patrimonio con exentos, sueldos con Editar, sueldo quitado y regla o rol que ya no existe) y
// las de Niveles y XP de #1351 (portada por secciones, configuración por filas con y sin canal o racha, usuarios,
// ignorados vacío, con filas y en la página 2, multiplicador guardado desde la página 2 y vista previa de la curva) y
// las de Recompensas y Ventajas de #1352 (filas con su acción, sin recompensas, rol borrado, quitar desde la fila,
// búsqueda paginada y sesión caducada, 80 recompensas, ventajas normales y con escalones largos paginadas) y las de
// Config Global y Eventos de #1353 (portada por filas con mantenimiento, activo y con textos largos, eventos inactivos,
// activos y en marcha cruzando la medianoche, el resultado del mensaje de mantenimiento y Elecciones o Duende abiertos
// desde el desplegable «Ir a un apartado…») y las de Duende IA, voz y probabilidad por canal de #1354 (panel por filas
// con Gemini y con OpenCode, voz sin ajustes, textos largos, probabilidad vacía, con filas, 0 % y canal borrado, 20
// canales en la primera y última página, quitar una fila y formulario guardado desde la página 2) y las de Apodos,
// Perfiles del Duende y Pronunciación de #1355 (filas con su acción, apodos recortados con su detalle, quitar con
// confirmación, fichas por secciones vacía y llena paginada, nombre largo, borrado con vuelta, diccionario vacío, con
// filas y confirmación de quitar, y las cabeceras corregidas de Usuarios XP y Probabilidad por canal) y las de Cripto,
// Casino, Tienda, ACL y Logros de #1356 (filas de ajustes con su botón, Cripto en pausa, Casino con RTP con decimales,
// Tienda desactivada, ACL vacía y con más de 10 reglas paginada y Logros con categorías desactivadas largas paginadas).
// Además saca las cabeceras dibujadas por sección
// de la base visual (#1345), con su caso de servidor sin nombre y con nombre muy largo. Todo sale de los payloads
// reales de los manejadores de /paneladmin (con su adaptador V2), con datos inventados y BD en memoria, sin Discord.
// HTML autocontenido y PNG.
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
const apodos = require("../src/systems/apodos");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const impuestos = require("../src/systems/impuestos");
const tramos = require("../src/systems/impuestos/tramos");
const sueldos = require("../src/systems/sueldos");
const vozDiccionario = require("../src/systems/vozDiccionario");
const xp = require("../src/systems/xpSystem");
const ventajas = require("../src/systems/ventajas");
const panelStats = require("../src/adminPanel/estadisticas");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const dibujoTienda = require("../src/paneles/tiendaDibujo");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const paneladmin = require("../src/commands/admin/paneladmin");
const adminAudit = require("../src/systems/adminAudit");
const rolesTemporales = require("../src/systems/rolesTemporales");
const moderacion = require("../src/systems/moderacion");
const calendario = require("../src/systems/calendario");
const torneos = require("../src/systems/torneos");
const probabilidadCanal = require("../src/systems/duende/probabilidadCanal");
const sugerencias = require("../src/systems/sugerencias");
const sorteos = require("../src/systems/sorteos");
const autoroles = require("../src/systems/autoroles");
const tickets = require("../src/systems/tickets");
const usoComandos = require("../src/systems/usoComandos");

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

const ultimo = (mock) => mock.calls.at(-1)?.[0];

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
        const payload = ultimo(it.editReply) || ultimo(it.update);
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
    for (let i = 0; i < 12; i++) {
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
    await guardar("01b5-banco-economia-deposito", "Panel admin · Economía y depósito", ultimo(economia.editReply));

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

async function guardarPanel1348() {
    const panel = (customId, extra = {}) => interaccion({ customId, ...extra });
    const guardar = (archivo, nombre, payload) => guardarPantalla(archivo, nombre, payload);

    const historial = panel("paneladmin_bank_historialglobal");
    await paneladmin.handleButton(historial.client, historial);
    await guardar("1348-01-historial-global-p1", "Panel admin · Historial global por filas (página 1)", ultimo(historial.editReply));
    const historial2 = panel("paneladmin_bank_historialglobal_page_1");
    await paneladmin.handleButton(historial2.client, historial2);
    await guardar("1348-02-historial-global-p2", "Panel admin · Historial global por filas (página 2)", ultimo(historial2.editReply));

    const acciones = [
        ["bank.balance.modify", { userId: VICTIMA, tipo: "efectivo", cantidad: 250 }],
        ["bank.user.reset", { userId: VICTIMA }],
        ["settings.loteria.update", { "loteria.precio": 100 }],
        ["moderacion.limpiar", { userId: VICTIMA, retirados: 2 }],
        ["roles.temporal_dar", { id: 7, userId: VICTIMA, roleId: "rol-vip", dias: 7 }],
        ["elecciones.abrir", { eleccionId: 3 }],
        ["tarea.manual", { tarea: "Resumen semanal" }],
        ["backup.manual", { fichero: "banco-2026-10-24.db", integra: true }],
        ["consulta.historial_global", undefined],
        ["consulta.buscar_usuario", { userId: VICTIMA }],
        ["xp.user.reset", { userId: VICTIMA }],
        ["settings.torneo.cancelar", { id: 12 }],
    ];
    for (const [action, details] of acciones) {
        adminAudit.logAdminAction({ guildId: G, actorId: ADMIN, action, details });
    }
    const audit = panel("paneladmin_audit");
    await paneladmin.handleButton(audit.client, audit);
    await guardar("1348-03-auditoria-p1", "Panel admin · Auditoría por filas (página 1)", ultimo(audit.update));
    const audit2 = panel("paneladmin_audit_page_1");
    await paneladmin.handleButton(audit2.client, audit2);
    await guardar("1348-04-auditoria-p2", "Panel admin · Auditoría por filas (página 2)", ultimo(audit2.update));

    const confirmarXp = panel("paneladmin_levels_user_reset_modal", {
        fields: { getSelectedUsers: () => new Map([[VICTIMA, {}]]) },
    });
    await paneladmin.handleModal(confirmarXp.client, confirmarXp);
    await guardar("1348-05-confirmar-reset-xp", "Panel admin · Confirmar reseteo de XP", ultimo(confirmarXp.editReply));
    const cancelarXp = panel("paneladmin_levels_cancel");
    await paneladmin.handleButton(cancelarXp.client, cancelarXp);
    await guardar("1348-06-cancelada-xp", "Panel admin · Reset de XP cancelado", ultimo(cancelarXp.update));
    const resultadoXp = panel(`paneladmin_levels_confirm_reset_${VICTIMA}`);
    await paneladmin.handleButton(resultadoXp.client, resultadoXp);
    await guardar("1348-07-resultado-reset-xp", "Panel admin · XP reseteada", ultimo(resultadoXp.update));

    const confirmarLimpiar = panel(`paneladmin_mod_limpiar_${VICTIMA}`);
    await paneladmin.handleButton(confirmarLimpiar.client, confirmarLimpiar);
    await guardar("1348-08-confirmar-limpiar-strikes", "Panel admin · Confirmar limpiar strikes", ultimo(confirmarLimpiar.update));

    const rtemp = rolesTemporales.registrar({ guildId: G, userId: VICTIMA, roleId: "rol-vip", porId: ADMIN, dias: 7 });
    const confirmarQuitar = panel(`paneladmin_rtemp_quitar_${rtemp.id}`);
    await paneladmin.handleButton(confirmarQuitar.client, confirmarQuitar);
    await guardar("1348-09-confirmar-quitar-rol", "Panel admin · Confirmar quitar rol temporal", ultimo(confirmarQuitar.update));
    const resultadoQuitar = panel(`paneladmin_rtemp_quitarsi_${rtemp.id}`);
    resultadoQuitar.guild.roles.cache.set("rol-vip", { id: "rol-vip", name: "VIP", position: 5, managed: false });
    await paneladmin.handleButton(resultadoQuitar.client, resultadoQuitar);
    await guardar("1348-10-resultado-quitar-rol", "Panel admin · Rol temporal quitado", ultimo(resultadoQuitar.update));

    const confirmarElecciones = panel("paneladmin_elec_confirmar_cancelar");
    await paneladmin.handleButton(confirmarElecciones.client, confirmarElecciones);
    await guardar(
        "1348-11-confirmar-cancelar-elecciones",
        "Panel admin · Confirmar cancelar elecciones",
        ultimo(confirmarElecciones.update),
    );

    const confirmarTorneo = panel("paneladmin_ecox_torneo_cancelar");
    await paneladmin.handleButton(confirmarTorneo.client, confirmarTorneo);
    await guardar("1348-12-confirmar-cancelar-torneo", "Panel admin · Confirmar cancelar torneo", ultimo(confirmarTorneo.update));
}

function interaccion1349(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1349() {
    const base = "g-muestra-1349";
    const boton = async (archivo, nombre, guildId, customId) => {
        const it = interaccion1349(guildId, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
        return it;
    };
    const modal = async (archivo, nombre, guildId, customId, fields) => {
        const it = interaccion1349(guildId, { customId, fields });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.reply));
        return it;
    };

    await boton("1349-01-economia-deposito", "Panel admin · Economía y depósito por filas", `${base}-economia`, "paneladmin_cfg_economia");
    await boton("1349-02-mas-economia-sin-torneo", "Panel admin · Más economía sin torneo", `${base}-vacio`, "paneladmin_ecox_home");

    const conCanal = torneos.crear({
        guildId: `${base}-inscripcion`,
        porId: ADMIN,
        juego: "blackjack",
        inscripcion: 500,
        empiezaEnMin: 60,
        horas: 2,
        channelId: "canal-torneo",
    }).torneo;
    await boton(
        "1349-03-mas-economia-inscripcion",
        `Panel admin · Más economía con torneo en inscripción (#${conCanal.id})`,
        `${base}-inscripcion`,
        "paneladmin_ecox_home",
    );

    const sinCanal = torneos.crear({
        guildId: `${base}-sin-canal`,
        porId: ADMIN,
        juego: "todos",
        inscripcion: 100,
        empiezaEnMin: 30,
        horas: 1,
    }).torneo;
    await boton(
        "1349-04-mas-economia-sin-canal",
        `Panel admin · Más economía con torneo sin canal (#${sinCanal.id})`,
        `${base}-sin-canal`,
        "paneladmin_ecox_home",
    );

    const enCurso = torneos.crear({
        guildId: `${base}-curso`,
        porId: ADMIN,
        juego: "tragaperras",
        inscripcion: 100,
        empiezaEnMin: 10,
        horas: 1,
    }).torneo;
    ["muestra-1349-u1", "muestra-1349-u2"].forEach((u) => torneos.inscribir(enCurso.id, u, Date.now()));
    torneos.avanzar(enCurso.id, enCurso.empieza);
    await boton(
        "1349-05-mas-economia-en-curso",
        `Panel admin · Más economía con torneo en curso (#${enCurso.id})`,
        `${base}-curso`,
        "paneladmin_ecox_home",
    );

    const terminado = torneos.crear({
        guildId: `${base}-terminado`,
        porId: ADMIN,
        juego: "tragaperras",
        inscripcion: 100,
        empiezaEnMin: 10,
        horas: 1,
    }).torneo;
    ["muestra-1349-t1", "muestra-1349-t2"].forEach((u) => torneos.inscribir(terminado.id, u, Date.now()));
    torneos.avanzar(terminado.id, terminado.empieza);
    torneos.avanzar(terminado.id, terminado.termina);
    await boton(
        "1349-06-mas-economia-terminado",
        `Panel admin · Más economía con torneo terminado (#${terminado.id})`,
        `${base}-terminado`,
        "paneladmin_ecox_home",
    );

    await modal(
        "1349-07-loteria-fuera-de-rango",
        "Panel admin · Más economía: valores fuera de rango",
        `${base}-economia`,
        "paneladmin_ecox_loteria_modal",
        {
            getTextInputValue: (c) => ({ precio: "0", max: "5" })[c],
            getSelectedChannels: () => new Map(),
        },
    );

    await modal(
        "1349-08-loteria-guardada",
        "Panel admin · Más economía: lotería guardada",
        `${base}-economia`,
        "paneladmin_ecox_loteria_modal",
        {
            getTextInputValue: (c) => ({ precio: "250", max: "5" })[c],
            getSelectedChannels: () => new Map([["canal-loteria", {}]]),
        },
    );

    const cancelar = torneos.crear({
        guildId: `${base}-cancelar`,
        porId: ADMIN,
        juego: "blackjack",
        inscripcion: 100,
        empiezaEnMin: 10,
        horas: 1,
    }).torneo;
    await boton(
        "1349-09-confirmar-cancelar-torneo",
        `Panel admin · Confirmar cancelar torneo (#${cancelar.id})`,
        `${base}-cancelar`,
        "paneladmin_ecox_torneo_cancelar",
    );
    await boton(
        "1349-10-torneo-cancelado",
        `Panel admin · Torneo cancelado (#${cancelar.id})`,
        `${base}-cancelar`,
        "paneladmin_ecox_torneo_cancelar_si",
    );
}

function interaccion1350(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1350() {
    const base = "g-muestra-1350";
    const boton = async (archivo, nombre, guildId, customId) => {
        const it = interaccion1350(guildId, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
    };
    const modal = async (archivo, nombre, guildId, customId, fields) => {
        const it = interaccion1350(guildId, { customId, fields });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.reply));
    };

    const gHome = `${base}-home`;
    impuestos.asegurarReglaPorDefecto(gHome);
    const reglaGeneral = impuestos.listarReglas(gHome)[0];
    tramos.ponerTramo(gHome, reglaGeneral.id, 10000, 20);
    impuestos.anadirRegla(gHome, { base: "compra", porcentaje: 8, destino: "sumidero" });
    await boton("1350-01-impuestos-home", "Panel admin · Impuestos por filas con reglas y tramos", gHome, "paneladmin_impuestos_home");
    await modal(
        "1350-02-impuestos-meta-guardada",
        "Panel admin · Impuestos: meta del bote guardada",
        gHome,
        "paneladmin_impuestos_meta_modal",
        { getTextInputValue: (c) => ({ meta: "100000", recompensa: "500" })[c] },
    );
    await modal(
        "1350-03-impuestos-regla-inexistente",
        "Panel admin · Impuestos: quitar una regla que no existe",
        gHome,
        "paneladmin_impuestos_remove_modal",
        { getTextInputValue: () => "999999" },
    );

    const gVacio = `${base}-sin-reglas`;
    const asegurar = impuestos.asegurarReglaPorDefecto;
    impuestos.asegurarReglaPorDefecto = () => {};
    try {
        await boton("1350-04-impuestos-sin-reglas", "Panel admin · Impuestos sin ninguna regla", gVacio, "paneladmin_impuestos_home");
    } finally {
        impuestos.asegurarReglaPorDefecto = asegurar;
    }

    const gPatrimonio = `${base}-patrimonio`;
    await boton("1350-05-patrimonio", "Panel admin · Impuesto de patrimonio por filas", gPatrimonio, "paneladmin_impuestos_patrimonio");
    await modal(
        "1350-06-patrimonio-exentos",
        "Panel admin · Patrimonio: roles exentos guardados",
        gPatrimonio,
        "paneladmin_impuestos_exentos_modal",
        {
            getSelectedRoles: () =>
                new Map([
                    ["111111111111111111", {}],
                    ["222222222222222222", {}],
                ]),
        },
    );

    const gSueldos = `${base}-sueldos`;
    sueldos.fijar(gSueldos, "111111111111111111", 500);
    sueldos.fijar(gSueldos, "222222222222222222", 200);
    await boton("1350-07-sueldos", "Panel admin · Sueldos por rol en filas", gSueldos, "paneladmin_impuestos_sueldos");
    const gUnSueldo = `${base}-un-sueldo`;
    sueldos.fijar(gUnSueldo, "111111111111111111", 200);
    await modal(
        "1350-08-sueldo-quitado",
        "Panel admin · Sueldos: quitar el sueldo de un rol (0)",
        gUnSueldo,
        "paneladmin_impuestos_sueldo_modal",
        {
            getTextInputValue: (c) => ({ cantidad: "0" })[c],
            getSelectedRoles: () => new Map([["111111111111111111", {}]]),
        },
    );

    const gPaginas = `${base}-paginas`;
    impuestos.asegurarReglaPorDefecto(gPaginas);
    for (let i = 0; i < 11; i++) {
        impuestos.anadirRegla(gPaginas, { base: "ingreso", porcentaje: (i % 90) + 1, destino: "bote" });
    }
    const reglaPagina2 = impuestos.listarReglas(gPaginas)[4];
    await modal(
        "1350-09-impuestos-pagina-2",
        "Panel admin · Impuestos: tras activar una regla de la página 2 vuelve a su página",
        gPaginas,
        "paneladmin_impuestos_toggle_modal",
        {
            getTextInputValue: () => String(reglaPagina2.id),
            getRadioGroup: () => "no",
        },
    );
    await boton(
        "1350-10-regla-ya-no-existe",
        "Panel admin · Impuestos: pulsar una regla que ya no existe",
        gHome,
        "paneladmin_impuestos_toggle_999999",
    );
    await boton(
        "1350-11-rol-ya-no-existe",
        "Panel admin · Sueldos: pulsar un rol que ya no tiene sueldo",
        gHome,
        "paneladmin_impuestos_sueldo_edit_rol-borrado",
    );
}

function interaccion1351(guildId, { canales = [], roles = [], ...extra } = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(roles.map((r) => [r.id, r])), fetch: async () => null },
            channels: { cache: new Map(canales.map((c) => [c.id, c])), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1351() {
    const base = "g-muestra-1351";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1351(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const modal = async (archivo, nombre, guildId, customId, fields, extra = {}) => {
        const it = interaccion1351(guildId, { customId, fields, ...extra });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const campos = (valores) => ({
        getTextInputValue: (id) => valores[id] ?? "",
        getSelectedChannels: () => (valores.channel_id ? new Map([[valores.channel_id, {}]]) : null),
        getSelectedRoles: () => (valores.role_id ? new Map([[valores.role_id, {}]]) : null),
        getSelectedUsers: () => (valores.user_id ? new Map([[valores.user_id, {}]]) : null),
    });
    const canal = (i) => `6100000000000000${String(i).padStart(2, "0")}`;
    const rol = (i) => `7100000000000000${String(i).padStart(2, "0")}`;

    const gHome = `${base}-home`;
    xp.ensureGuildDefaults(gHome);
    xp.setConfig(gHome, "xp_multiplier", 1.5);
    xp.setReward(gHome, 5, rol(1), "Aprendiz");
    xp.setRewardDescription(gHome, 5, rol(1), "Entra al gremio de los exploradores");
    xp.setReward(gHome, 10, rol(2), "Veterano");
    xp.setRewardDescription(gHome, 10, rol(2), "Desbloquea los canales secretos del bosque");
    xp.addIgnoredChannel(gHome, canal(1), "Canal 01");
    xp.addIgnoredChannel(gHome, canal(2), "Canal 02");
    xp.addIgnoredRole(gHome, rol(3), "Mudos");
    xp.setMultiplicadorCanal(gHome, canal(3), 2);
    await boton("1351-01-niveles-home", "Panel admin · Niveles y XP por secciones", gHome, "paneladmin_levels_home");

    const gConfig = `${base}-config`;
    xp.ensureGuildDefaults(gConfig);
    xp.setConfig(gConfig, "xp_announce_channel_id", canal(4));
    xp.setConfig(gConfig, "xp_daily_cap", 500);
    const existe = [{ id: canal(4), name: "anuncios" }];
    await boton("1351-02-config", "Panel admin · Configuración XP por filas", gConfig, "paneladmin_levels_config", { canales: existe });

    const gSinCanal = `${base}-sin-canal`;
    xp.ensureGuildDefaults(gSinCanal);
    xp.setConfig(gSinCanal, "streak_enabled", "0");
    await boton(
        "1351-03-config-sin-canal-racha-off",
        "Panel admin · Configuración sin canal de anuncios y racha desactivada",
        gSinCanal,
        "paneladmin_levels_config",
    );
    await boton(
        "1351-04-config-canal-borrado",
        "Panel admin · Configuración con el canal de anuncios borrado",
        gConfig,
        "paneladmin_levels_config",
    );

    const gUsuarios = `${base}-usuarios`;
    xp.setConfig(gUsuarios, "streak_enabled", "0");
    await boton("1351-05-usuarios", "Panel admin · Usuarios XP por filas", gUsuarios, "paneladmin_levels_users");
    await modal(
        "1351-06-perfil-xp",
        "Panel admin · Perfil XP en V2 privada",
        gUsuarios,
        "paneladmin_levels_user_view_modal",
        campos({ user_id: VICTIMA }),
    );

    const gVacio = `${base}-ignorados-vacio`;
    await boton("1351-07-ignorados-vacio", "Panel admin · Ignorados sin canales ni roles", gVacio, "paneladmin_levels_ignored");
    await boton("1351-08-ignorados-filas", "Panel admin · Ignorados por filas con su acción", gHome, "paneladmin_levels_ignored");

    const gMuchos = `${base}-ignorados-muchos`;
    for (let i = 1; i <= 12; i++) xp.addIgnoredChannel(gMuchos, canal(i), `Canal ${String(i).padStart(2, "0")}`);
    for (let i = 1; i <= 3; i++) xp.addIgnoredRole(gMuchos, rol(i), `Rol ${String(i).padStart(2, "0")}`);
    for (let i = 1; i <= 4; i++) xp.setMultiplicadorCanal(gMuchos, canal(i), i + 1);
    await boton("1351-09-ignorados-pagina-2", "Panel admin · Ignorados con muchos: página 2", gMuchos, "paneladmin_levels_ignored_p_1");
    await modal(
        "1351-10-ignorados-mult-guardado",
        "Panel admin · Multiplicador guardado desde la página 2",
        gMuchos,
        `paneladmin_levels_mult_modal_${canal(6)}`,
        campos({ multiplicador: "3" }),
    );

    const gCurva = `${base}-curva`;
    xp.ensureGuildDefaults(gCurva);
    await boton("1351-11-curva-preview", "Panel admin · Vista previa de la curva de XP", gCurva, "paneladmin_levels_formula_preview");
    const segunda = interaccion1351(gCurva, { customId: "paneladmin_levels_formula_preview_p_1" });
    await paneladmin.handleButton(segunda.client, segunda);
    await guardarPantalla(
        "1351-12-curva-pagina-2",
        "Panel admin · Vista previa de la curva: página 2",
        ultimo(segunda.editReply) || ultimo(segunda.update),
    );
}

async function guardarPanel1352() {
    const base = "g-muestra-1352";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1351(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const modal = async (archivo, nombre, guildId, customId, values, extra = {}) => {
        const it = interaccion1351(guildId, {
            customId,
            fields: {
                getTextInputValue: (id) => values[id] ?? "",
                getSelectedRoles: () => (values.role_id ? new Map([[values.role_id, {}]]) : null),
            },
            ...extra,
        });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const rol = (i) => `8100000000000000${String(i).padStart(2, "0")}`;

    const gFilas = `${base}-filas`;
    xp.setReward(gFilas, 5, rol(1), "Aprendiz");
    xp.setRewardDescription(gFilas, 5, rol(1), "Entra al gremio de los exploradores", "🚶");
    xp.setReward(gFilas, 10, rol(2), "Veterano");
    const roles = [
        { id: rol(1), name: "Aprendiz", position: 5 },
        { id: rol(2), name: "Veterano", position: 4 },
        { id: rol(3), name: "Moderador del bosque encantado y de los caminos secretos", position: 3 },
    ];
    await boton("1352-01-recompensas-filas", "Panel admin · Recompensas por filas con su acción", gFilas, "paneladmin_levels_rewards", {
        roles,
    });
    await boton(
        "1352-02-recompensas-vacio",
        "Panel admin · Recompensas sin ninguna configurada",
        `${base}-vacio`,
        "paneladmin_levels_rewards",
    );
    await boton(
        "1352-03-recompensas-rol-borrado",
        "Panel admin · Recompensas con un rol que ya no existe",
        gFilas,
        "paneladmin_levels_rewards",
        { roles: roles.slice(0, 1) },
    );
    await boton(
        "1352-04-recompensas-quitar-fila",
        "Panel admin · Recompensa quitada desde su fila",
        gFilas,
        `paneladmin_levels_reward_rowremove_5_${rol(1)}`,
        { roles },
    );

    const gMuchas = `${base}-muchas`;
    const roles80 = [];
    for (let nivel = 1; nivel <= 80; nivel++) {
        const roleId = `820000000000${String(nivel).padStart(5, "0")}`;
        const nombre = `Rol del nivel ${nivel} con un nombre bastante largo del bosque`;
        roles80.push({ id: roleId, name: nombre, position: 90 - nivel });
        xp.setReward(gMuchas, nivel, roleId, nombre);
        xp.setRewardDescription(gMuchas, nivel, roleId, `Desbloquea el contenido del nivel ${nivel} ` + "x".repeat(120), "🔓");
    }
    await boton(
        "1352-05-recompensas-80-pagina-1",
        "Panel admin · 80 recompensas con descripciones largas",
        gMuchas,
        "paneladmin_levels_rewards",
        {
            roles: roles80,
        },
    );
    await boton("1352-06-recompensas-80-ultima", "Panel admin · 80 recompensas: última página", gMuchas, "paneladmin_levels_rewards_p_15", {
        roles: roles80,
    });

    const gBuscar = `${base}-buscar`;
    const rolesBuscar = [];
    for (let i = 1; i <= 30; i++) {
        rolesBuscar.push({ id: `8300000000000000${String(i).padStart(2, "0")}`, name: `Moderador ${i}`, position: 40 - i });
    }
    await modal(
        "1352-07-buscar-rol-pagina-1",
        "Panel admin · Buscar rol: resultados paginados",
        gBuscar,
        "paneladmin_levels_reward_search_modal",
        { nivel: "12", query: "moderador" },
        { roles: rolesBuscar },
    );
    const buscar = interaccion1351(gBuscar, {
        customId: "paneladmin_levels_reward_search_page_12_1",
        roles: rolesBuscar,
    });
    await paneladmin.handleButton(buscar.client, buscar);
    await guardarPantalla(
        "1352-08-buscar-rol-pagina-2",
        "Panel admin · Buscar rol: página 2",
        ultimo(buscar.editReply) || ultimo(buscar.update),
    );
    await boton(
        "1352-09-buscar-rol-caducada",
        "Panel admin · Buscar rol con la sesión caducada",
        `${base}-caducada`,
        "paneladmin_levels_reward_search_page_12_0",
    );

    const gVentajas = `${base}-ventajas`;
    await boton("1352-10-ventajas-filas", "Panel admin · Ventajas por filas con sus escalones", gVentajas, "paneladmin_levels_ventajas");
    const gLargas = `${base}-ventajas-largas`;
    const largos = Array.from({ length: 20 }, (_, i) => [i * 10 + 1, 123456789]);
    for (const clave of Object.keys(ventajas.VENTAJAS)) ventajas.guardarEscalones(gLargas, clave, largos);
    await boton(
        "1352-11-ventajas-largas-pagina-1",
        "Panel admin · Ventajas con escalones enormes paginadas",
        gLargas,
        "paneladmin_levels_ventajas",
    );
    await boton(
        "1352-12-ventajas-largas-pagina-2",
        "Panel admin · Ventajas con escalones enormes: página 2",
        gLargas,
        "paneladmin_levels_ventajas_p_1",
    );
}

function interaccion1353(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1353() {
    const base = "g-muestra-1353";
    const boton = async (archivo, nombre, guildId, customId) => {
        const it = interaccion1353(guildId, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
        return it;
    };
    const modal = async (archivo, nombre, guildId, customId, fields) => {
        const it = interaccion1353(guildId, { customId, fields });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const selector = async (archivo, nombre, guildId, valor) => {
        const it = interaccion1353(guildId, { customId: "paneladmin_cfg_ir", values: [valor] });
        await paneladmin.handleStringSelect(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
    };

    const g = `${base}-config`;
    await boton("1353-01-config-global", "Panel admin · Configuración Global por filas", g, "paneladmin_cfg_home");
    await boton("1353-02-config-global-pagina-2", "Panel admin · Configuración Global: página 2", g, "paneladmin_cfg_home_p_1");
    await selector(
        "1353-10-config-global-selector-elecciones",
        "Panel admin · Elecciones abiertas desde el desplegable Ir a un apartado…",
        g,
        "paneladmin_elec_home",
    );
    await selector(
        "1353-11-config-global-selector-duende",
        "Panel admin · Duende IA abierto desde el desplegable Ir a un apartado…",
        g,
        "paneladmin_cfg_duende",
    );
    await boton(
        "1353-03-config-global-mantenimiento",
        "Panel admin · Configuración Global con mantenimiento activo",
        g,
        "paneladmin_cfg_mantenimiento",
    );
    await modal(
        "1353-04-mantenimiento-mensaje-guardado",
        "Panel admin · Mensaje de mantenimiento guardado",
        g,
        "paneladmin_cfg_mantenimiento_modal",
        { getTextInputValue: () => "Volvemos en un rato." },
    );

    const gLargos = `${base}-largos`;
    guildSettings.setManySettings(gLargos, {
        "duende.model": "modelo-" + "m".repeat(250),
        "mantenimiento.activo": true,
        "mantenimiento.mensaje": "m".repeat(300),
    });
    await boton(
        "1353-05-config-global-largos",
        "Panel admin · Configuración Global con textos largos y mantenimiento activo",
        gLargos,
        "paneladmin_cfg_home",
    );

    const gEventos = `${base}-eventos`;
    await boton("1353-06-eventos-inactivos", "Panel admin · Eventos desactivados", gEventos, "paneladmin_cfg_eventos");
    guildSettings.setManySettings(gEventos, {
        "eventos.xp_activo": 1,
        "eventos.xp_mult": 2,
        "eventos.xp_desde": 22,
        "eventos.xp_hasta": 1,
        "eventos.casino_activo": 1,
        "eventos.casino_pct": 150,
    });
    const ahoraReal = Date.now;
    try {
        Date.now = () => Date.UTC(2026, 9, 14, 10);
        await boton("1353-07-eventos-activos", "Panel admin · Eventos activos fuera de su horario", gEventos, "paneladmin_cfg_eventos");
        Date.now = () => Date.UTC(2026, 9, 16, 22, 30);
        await boton(
            "1353-08-eventos-en-marcha",
            "Panel admin · Eventos en marcha (medianoche y fin de semana)",
            gEventos,
            "paneladmin_cfg_eventos",
        );
        await boton(
            "1353-09-config-global-eventos-en-marcha",
            "Panel admin · Configuración Global con eventos en marcha",
            gEventos,
            "paneladmin_cfg_home_p_1",
        );
    } finally {
        Date.now = ahoraReal;
    }
}

function interaccion1354(guildId, { nombre = "Bosque Encantado", canales = [], ...extra } = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: nombre,
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(canales.map((id) => [id, { id }])), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1354() {
    const base = "g-muestra-1354";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1354(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
    };
    const modal = async (archivo, nombre, guildId, customId, fields, extra = {}) => {
        const it = interaccion1354(guildId, { customId, fields, ...extra });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const canal = (i) => `9100000000000000${String(i).padStart(2, "0")}`;

    const gNormal = `${base}-normal`;
    guildSettings.setManySettings(gNormal, {
        "duende.model": "gemini-2.5-flash",
        "duende.allowed_channel_id": canal(1),
        "duende.espontaneo_enabled": 1,
        "duende.espontaneo_channel_id": canal(2),
        "duende.madrugada_activa": 1,
        "duende.madrugada_desde": 22,
        "duende.madrugada_hasta": 7,
        "duende.canales_formales": `${canal(3)},${canal(4)}`,
        "duende.voz": "es-ES-XimenaNeural",
        "duende.voz_velocidad": 20,
    });
    guildSettings.setSetting(
        gNormal,
        "duende.canales_probabilidad",
        probabilidadCanal.serializar([
            { canalId: canal(5), porcentaje: 0 },
            { canalId: canal(6), porcentaje: 75 },
        ]),
    );
    await boton("1354-01-duende-panel", "Panel admin · Duende IA por filas", gNormal, "paneladmin_cfg_duende", {
        canales: [canal(1), canal(2), canal(3), canal(4), canal(6)],
    });

    const gSinVoz = `${base}-sin-voz`;
    await boton("1354-02-duende-voz-sin-ajustes", "Panel admin · Duende IA con la voz por defecto", gSinVoz, "paneladmin_cfg_duende");

    const antes = { chat: process.env.OPENCODE_CHAT, clave: process.env.OPENCODE_API_KEY, modelo: process.env.OPENCODE_CHAT_MODEL };
    try {
        process.env.OPENCODE_CHAT = "1";
        process.env.OPENCODE_API_KEY = "clave-de-muestra";
        process.env.OPENCODE_CHAT_MODEL = "hy4-flash";
        await boton("1354-03-duende-opencode", "Panel admin · Duende IA con OpenCode activo", gNormal, "paneladmin_cfg_duende");
    } finally {
        for (const [k, v] of [
            ["OPENCODE_CHAT", antes.chat],
            ["OPENCODE_API_KEY", antes.clave],
            ["OPENCODE_CHAT_MODEL", antes.modelo],
        ])
            if (v === undefined) delete process.env[k];
            else process.env[k] = v;
    }

    const gLargos = `${base}-largos`;
    const formales = Array.from({ length: 40 }, (_, i) => String(920000000000000000n + BigInt(i))).join(",");
    guildSettings.setManySettings(gLargos, {
        "duende.model": "modelo-" + "m".repeat(1200),
        "duende.canales_formales": formales,
    });
    await boton("1354-04-duende-largos", "Panel admin · Duende IA con textos y canales formales largos", gLargos, "paneladmin_cfg_duende", {
        nombre: "Servidor con un nombre larguísimo ".repeat(6),
    });

    await boton(
        "1354-05-probabilidad-vacia",
        "Panel admin · Probabilidad por canal sin ajustes",
        `${base}-prob-vacia`,
        "paneladmin_cfg_duende_prob",
    );

    await boton(
        "1354-06-probabilidad-filas",
        "Panel admin · Probabilidad por canal con 0 % y un canal borrado",
        gNormal,
        "paneladmin_cfg_duende_prob",
        { canales: [canal(1), canal(2), canal(3), canal(4), canal(6)] },
    );

    const gMuchos = `${base}-prob-muchos`;
    const entradas = Array.from({ length: 20 }, (_, i) => ({ canalId: canal(i + 10), porcentaje: i === 7 ? 0 : (i + 1) * 5 }));
    guildSettings.setSetting(gMuchos, "duende.canales_probabilidad", probabilidadCanal.serializar(entradas));
    await boton(
        "1354-07-probabilidad-20-p1",
        "Panel admin · Probabilidad por canal con 20 canales: página 1",
        gMuchos,
        "paneladmin_cfg_duende_prob",
    );
    await boton(
        "1354-08-probabilidad-20-ultima",
        "Panel admin · Probabilidad por canal con 20 canales: última página",
        gMuchos,
        "paneladmin_cfg_duende_prob_p_3",
    );

    const gQuitar = `${base}-prob-quitar`;
    guildSettings.setSetting(
        gQuitar,
        "duende.canales_probabilidad",
        probabilidadCanal.serializar([
            { canalId: canal(30), porcentaje: 20 },
            { canalId: canal(31), porcentaje: 0 },
            { canalId: canal(32), porcentaje: 90 },
        ]),
    );
    await boton(
        "1354-09-probabilidad-quitar-fila",
        "Panel admin · Probabilidad por canal: quitar un canal desde su fila",
        gQuitar,
        `paneladmin_cfg_duende_prob_row_${canal(31)}`,
    );
    await modal(
        "1354-10-probabilidad-guardada-pagina-2",
        "Panel admin · Probabilidad por canal: forma guardada desde la página 2",
        gMuchos,
        "paneladmin_cfg_duende_prob_set_modal",
        {
            getTextInputValue: (c) => (c === "porcentaje" ? "42" : ""),
            getSelectedChannels: () => new Map([[canal(17), {}]]),
        },
    );

    const gVoz = `${base}-voz-guardada`;
    await modal("1354-11-voz-guardada", "Panel admin · Voz del Duende guardada desde el panel", gVoz, "paneladmin_cfg_duende_voz_modal", {
        getStringSelectValues: (c) => [{ voz: "es-ES-XimenaNeural", velocidad: "30", tono: "10", volumen: "-20" }[c] ?? ""],
    });
}

function interaccion1355(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1355() {
    const base = "g-muestra-1355";
    const boton = async (archivo, nombre, guildId, customId) => {
        const it = interaccion1355(guildId, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
        return ultimo(it.editReply) || ultimo(it.update);
    };
    const modal = async (archivo, nombre, guildId, customId, fields) => {
        const it = interaccion1355(guildId, { customId, fields });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const select = async (archivo, nombre, guildId, customId, values) => {
        const it = interaccion1355(guildId, { customId, values });
        await paneladmin.handleStringSelect(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
        return ultimo(it.editReply) || ultimo(it.update);
    };

    const gApodos = `${base}-apodos`;
    apodos.anadir(gApodos, "111111111111111111", "Raúl", true);
    apodos.anadir(gApodos, "111111111111111111", "el marcos");
    apodos.anadir(gApodos, "111111111111111111", "coneyo");
    apodos.anadir(gApodos, "222222222222222222", "perro");
    await boton("1355-01-apodos-filas", "Panel admin · Apodos por filas con su acción", gApodos, "paneladmin_apodos_home");
    await modal(
        "1355-02-apodos-anadir-resultado",
        "Panel admin · Apodos: apodo añadido desde la fila",
        gApodos,
        "paneladmin_apodos_add_modal_111111111111111111",
        { getTextInputValue: (c) => ({ apodo: "nuevo", principal: "no" })[c] ?? "" },
    );
    await modal(
        "1355-03-apodos-confirmar-quitar",
        "Panel admin · Apodos: confirmación al quitar",
        gApodos,
        "paneladmin_apodos_remove_modal",
        { getTextInputValue: (c) => (c === "apodo" ? "coneyo" : "") },
    );

    const gApodosLargos = `${base}-apodos-largos`;
    const idLargo = "333333333333333333";
    apodos.anadir(gApodosLargos, idLargo, "Principal del bosque", true);
    for (let k = 0; k < 45; k++) apodos.anadir(gApodosLargos, idLargo, `apodo ${String(k).padStart(2, "0")} ${"x".repeat(40)}`);
    await boton(
        "1355-04-apodos-recortado",
        "Panel admin · Apodos: fila recortada con aviso y Ver",
        gApodosLargos,
        "paneladmin_apodos_home",
    );
    await boton(
        "1355-05-apodos-detalle",
        "Panel admin · Apodos: detalle completo de una persona",
        gApodosLargos,
        `paneladmin_apodos_ver_${idLargo}`,
    );
    await boton("1355-06-apodos-vacio", "Panel admin · Apodos sin ninguna persona", `${base}-apodos-vacio`, "paneladmin_apodos_home");

    const gPerfiles = `${base}-perfiles`;
    perfiles.guardarDescripcion({ discordId: "111111111111111111", username: "ana", nombre: "Ana", descripcion: "" });
    perfiles.guardarDescripcion({ discordId: "222222222222222222", username: "luis", nombre: "Luis", descripcion: "Fan del bosque." });
    db.prepare("INSERT INTO duende_perfiles (username, nombre, descripcion, notas) VALUES ('viejo', 'Viejo', NULL, '[]')").run();
    await boton("1355-07-perfiles-filas", "Panel admin · Perfiles del Duende por filas", gPerfiles, "paneladmin_perfiles_home");
    const pAna = perfiles.perfilPorDiscordId("111111111111111111");
    await boton("1355-08-perfil-vacio", "Panel admin · Perfil sin descripción ni notas", gPerfiles, `paneladmin_perfiles_ver_${pAna.id}`);
    await boton(
        "1355-09-perfil-confirmar-borrar",
        "Panel admin · Perfil: confirmación de borrar con vuelta",
        gPerfiles,
        `paneladmin_perfiles_borrar_${pAna.id}`,
    );
    await boton(
        "1355-10-perfil-borrado",
        "Panel admin · Perfil borrado con vuelta a la lista",
        gPerfiles,
        `paneladmin_perfiles_borrarok_${pAna.id}`,
    );

    const gLleno = `${base}-perfil-lleno`;
    const pLleno = perfiles.asegurarPerfil({ id: "444444444444444444", username: "lleno" }, "Perfil Lleno");
    const descripcion = "Le gusta pasear por el bosque y contar historias largas a todo el que pasa. ".repeat(45).slice(0, 4000);
    const notas = Array.from({ length: 15 }, (_, i) => `Nota ${i + 1}: ${"recuerda lo que le contó al Duende ".repeat(5)}`.slice(0, 200));
    perfiles.actualizarPerfil(pLleno.id, {
        nombre: pLleno.name,
        username: pLleno.username,
        discordId: pLleno.discordId,
        descripcion,
        notas,
    });
    await boton("1355-11-perfil-lleno-p1", "Panel admin · Perfil lleno paginado: página 1", gLleno, `paneladmin_perfiles_ver_${pLleno.id}`);
    await boton(
        "1355-12-perfil-lleno-ultima",
        "Panel admin · Perfil lleno paginado: última página",
        gLleno,
        `paneladmin_perfiles_pagina_${pLleno.id}_99`,
    );

    const gNombreLargo = `${base}-perfil-nombre-largo`;
    const pNombre = perfiles.asegurarPerfil({ id: "555555555555555555", username: "largo" }, "Corto");
    db.prepare("UPDATE duende_perfiles SET nombre = ? WHERE id = ?").run("Nombre muy largo del bosque ".repeat(12), pNombre.id);
    await boton(
        "1355-13-perfiles-nombre-largo",
        "Panel admin · Perfil con nombre muy largo: lista con aviso",
        gNombreLargo,
        "paneladmin_perfiles_home",
    );

    const gDicc = `${base}-dicc`;
    for (let k = 0; k < 12; k++) {
        vozDiccionario.guardar(gDicc, { escrito: `palabra ${String(k).padStart(2, "0")}`, pronunciado: `sonido ${k}` });
    }
    await boton("1355-14-diccionario-filas", "Panel admin · Pronunciación por filas con su acción", gDicc, "paneladmin_cfg_duende_dicc");
    await boton(
        "1355-15-diccionario-vacio",
        "Panel admin · Pronunciación sin entradas",
        `${base}-dicc-vacio`,
        "paneladmin_cfg_duende_dicc",
    );
    const entrada = vozDiccionario.listar(gDicc)[8];
    await select(
        "1355-16-diccionario-confirmar-quitar",
        "Panel admin · Pronunciación: confirmación al quitar",
        gDicc,
        "paneladmin_cfg_duende_dicc_remove_sel",
        [String(entrada.id)],
    );
    await boton(
        "1355-17-diccionario-quitada",
        "Panel admin · Pronunciación: entrada quitada y vuelta a su página",
        gDicc,
        `paneladmin_cfg_duende_dicc_removeok_${entrada.id}`,
    );

    const gCabeceras = `${base}-cabeceras`;
    await boton("1355-18-usuarios-xp", "Panel admin · Niveles → Usuarios con subtítulo entero", gCabeceras, "paneladmin_levels_users");
    await boton(
        "1355-19-probabilidad-canal",
        "Panel admin · Probabilidad por canal con subtítulo entero",
        gCabeceras,
        "paneladmin_cfg_duende_prob",
    );

    const original = dibujoAdmin.renderizarCabecera;
    for (const [archivo, customId] of [
        ["1355-20-cabecera-usuarios", "paneladmin_levels_users"],
        ["1355-21-cabecera-probabilidad", "paneladmin_cfg_duende_prob"],
    ]) {
        let datos = null;
        limpiarCachesImagen();
        dibujoAdmin.renderizarCabecera = async (d, o) => {
            datos = d;
            return original(d, o);
        };
        try {
            const it = interaccion1355(gCabeceras, { customId });
            await paneladmin.handleButton(it.client, it);
        } finally {
            dibujoAdmin.renderizarCabecera = original;
        }
        const png = await original(datos);
        fs.writeFileSync(path.join(outDir, `${archivo}.png`), png);
        console.log(`${archivo}.png`);
    }
}

function interaccion1356(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1356() {
    const base = "g-muestra-1356";
    const boton = async (archivo, nombre, guildId, customId) => {
        const it = interaccion1356(guildId, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update));
    };

    const gCripto = `${base}-cripto`;
    guildSettings.setManySettings(gCripto, {
        "cripto.max_impacto_pct": 5,
        "cripto.eventos_canal": "555555555555555555",
    });
    await boton("1356-01-cripto-filas", "Panel admin · Cripto por filas de ajustes", gCripto, "paneladmin_cfg_cripto");

    const gCriptoPausa = `${base}-cripto-pausa`;
    guildSettings.setSetting(gCriptoPausa, "cripto.pausa", true);
    await boton("1356-02-cripto-en-pausa", "Panel admin · Cripto con el mercado en pausa", gCriptoPausa, "paneladmin_cfg_cripto");

    const gCasino = `${base}-casino`;
    guildSettings.setManySettings(gCasino, {
        "casino.rtp_blackjack": 97.5,
        "casino.rtp_tragaperras": 95.25,
        "casino.min_bet": 25,
        "casino.max_bet": 4000,
        "casino.daily_limit": 10,
        "casino.max_bet_ruleta": 2000,
        "casino.cooldown_sec_ppt": 20,
    });
    await boton("1356-03-casino-rtp-decimales", "Panel admin · Casino por filas con RTP con decimales", gCasino, "paneladmin_cfg_casino");

    const gTienda = `${base}-tienda`;
    guildSettings.setManySettings(gTienda, {
        "tienda.buy_cooldown_sec": 5,
        "tienda.daily_limit": 10,
        "tienda.notif_channel_id": "555555555555555555",
    });
    await boton("1356-04-tienda-filas", "Panel admin · Tienda por filas de ajustes", gTienda, "paneladmin_cfg_tienda");

    const gTiendaOff = `${base}-tienda-off`;
    guildSettings.setManySettings(gTiendaOff, {
        "tienda.enabled": false,
        "tienda.buy_cooldown_sec": 30,
        "tienda.daily_limit": 5,
    });
    await boton("1356-05-tienda-desactivada", "Panel admin · Tienda desactivada", gTiendaOff, "paneladmin_cfg_tienda");

    await boton("1356-06-acl-vacia", "Panel admin · ACL sin reglas", `${base}-acl-vacia`, "paneladmin_cfg_acl");

    const gAcl = `${base}-acl`;
    for (let i = 0; i < 22; i++) {
        guildSettings.setCommandAcl(gAcl, `comando${String(i).padStart(2, "0")}`, {
            enabled: i % 3 !== 0,
            allowedChannels: i % 2 ? ["111111111111111111", "222222222222222222"] : [],
            allowedRoles: i % 4 === 0 ? ["333333333333333333"] : [],
        });
    }
    await boton("1356-07-acl-22-pagina-1", "Panel admin · ACL con 22 reglas: página 1", gAcl, "paneladmin_cfg_acl");
    await boton("1356-08-acl-22-ultima", "Panel admin · ACL con 22 reglas: última página", gAcl, "paneladmin_cfg_acl_p_99");

    const gLogros = `${base}-logros`;
    guildSettings.setManySettings(gLogros, {
        "logros.reward_multiplier": 1.5,
        "logros.notify_channel_id": "555555555555555555",
        "logros.disabled_categories": "casino,apuestas,logros-plex",
    });
    await boton("1356-09-logros-filas", "Panel admin · Logros por filas de ajustes", gLogros, "paneladmin_cfg_logros");

    const gLogrosLargos = `${base}-logros-largos`;
    guildSettings.setSetting(
        gLogrosLargos,
        "logros.disabled_categories",
        Array.from({ length: 120 }, (_, i) => `categoria-desactivada-${String(i).padStart(3, "0")}`).join(","),
    );
    await boton(
        "1356-10-logros-categorias-largas-p1",
        "Panel admin · Logros con categorías desactivadas largas: página 1",
        gLogrosLargos,
        "paneladmin_cfg_logros",
    );
    await boton(
        "1356-11-logros-categorias-largas-ultima",
        "Panel admin · Logros con categorías desactivadas largas: última página",
        gLogrosLargos,
        "paneladmin_cfg_logros_p_99",
    );
}

function interaccion1357(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map(), fetch: async () => null },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

function idsDePayload(payload) {
    const lista = [];
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return;
        if (c.custom_id) lista.push(c.custom_id);
        for (const hijo of Array.isArray(c.components) ? c.components : []) recorrer(hijo);
        if (c.accessory) recorrer(c.accessory);
    };
    const j = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
    for (const c of Array.isArray(j.components) ? j.components : []) recorrer(c);
    return lista;
}

async function guardarPanel1357() {
    const base = "g-muestra-1357";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1357(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };

    const gComunidad = `${base}-comunidad`;
    guildSettings.setManySettings(gComunidad, {
        "avisos.cumple_channel_id": "111111111111111111",
        "bienvenida.canal_id": "222222222222222222",
        "bienvenida.texto": "¡Hola {usuario}! Qué alegría verte por el bosque. Pásalo bien y mira /ayuda.",
        "sugerencias.canal_id": "333333333333333333",
        "tickets.canal_id": "444444444444444444",
    });
    for (let i = 0; i < 7; i++) {
        sugerencias.crear({
            guildId: gComunidad,
            userId: `muestra-autor-${i}`,
            texto: `Sugerencia ${String(i).padStart(2, "0")} para el bosque: ` + "una idea con algo más de texto ".repeat(3),
        });
    }
    await boton("1357-01-comunidad-filas", "Panel admin · Comunidad por filas", gComunidad, "paneladmin_com_home");
    await boton(
        "1357-02-sugerencias-revisar-filas",
        "Panel admin · Sugerencias pendientes por filas",
        gComunidad,
        "paneladmin_com_revisar",
    );
    const idSugerencia = sugerencias.pendientes(gComunidad, 1000)[0].id;
    await boton(
        "1357-03-sugerencias-detalle",
        "Panel admin · Detalle de una sugerencia",
        gComunidad,
        `paneladmin_com_sug_ver_${idSugerencia}`,
    );
    const gVacio = `${base}-sugerencias-vacio`;
    await boton("1357-04-sugerencias-vacio", "Panel admin · Sugerencias sin ninguna pendiente", gVacio, "paneladmin_com_revisar");

    const gMuchas = `${base}-sugerencias-muchas`;
    for (let i = 0; i < 25; i++) {
        sugerencias.crear({
            guildId: gMuchas,
            userId: `muestra-autor-muchas-${i}`,
            texto: `Sugerencia larga ${String(i).padStart(2, "0")}: ` + "texto del bosque ".repeat(40),
        });
    }
    const paginasSugerencias = await seguirPantalla("paneladmin_com_revisar", { guildId: gMuchas });
    await guardarExtremos("1357-05-sugerencias-25", "Panel admin · 25 sugerencias pendientes", paginasSugerencias);

    await boton("1357-06-tickets-sin-publicar", "Panel admin · Tickets sin configurar", `${base}-tickets-vacio`, "paneladmin_tic_home");

    const gTickets = `${base}-tickets`;
    const categorias = [
        "General",
        "Dudas del servidor",
        "Reportar un problema",
        "Apelar una sanción",
        "Sugerencias de eventos",
        "Ayuda con Plex",
        "Ayuda con Sonidos",
    ];
    guildSettings.setManySettings(gTickets, {
        "tickets.canal_id": "444444444444444444",
        "tickets.rol_staff": "555555555555555555",
        "tickets.canal_logs": "666666666666666666",
        "tickets.categorias": categorias.join("\n"),
    });
    for (let i = 0; i < 7; i++) {
        tickets.abrir({
            guildId: gTickets,
            autorId: `77777777777777770${i}`,
            categoria: categorias[i % categorias.length],
            asunto: `Necesito ayuda con un asunto del bosque (${i})`,
            ahora: AHORA + i,
        });
    }
    await boton("1357-07-tickets-configurado", "Panel admin · Tickets configurados con abiertos", gTickets, "paneladmin_tic_home");

    const gAutoroles = `${base}-autoroles`;
    for (let i = 0; i < 8; i++) {
        autoroles.guardar(gAutoroles, [
            ...autoroles.lista(gAutoroles),
            {
                roleId: `88888888888888880${i}`,
                etiqueta: `Rol del bosque ${i + 1}`,
                emoji: "🌿",
                grupo: i < 4 ? "colores" : "",
            },
        ]);
    }
    await boton("1357-08-autoroles-filas", "Panel admin · Autoroles por filas", gAutoroles, "paneladmin_cfg_autoroles");
    await boton("1357-09-autoroles-vacio", "Panel admin · Autoroles sin ninguno", `${base}-autoroles-vacio`, "paneladmin_cfg_autoroles");
    await boton(
        "1357-10-autoroles-confirmar-quitar",
        "Panel admin · Autoroles: confirmación al quitar",
        gAutoroles,
        "paneladmin_cfg_autoroles_quitar_888888888888888801",
    );

    const gSorteos = `${base}-sorteos`;
    const idsSorteos = [];
    for (let i = 0; i < 21; i++) {
        const r = sorteos.crear({
            guildId: gSorteos,
            channelId: "999999999999999999",
            premioTipo: "dinero",
            premioValor: 500 + i * 100,
            premioNombre: String(500 + i * 100),
            ganadores: (i % 3) + 1,
            horas: 24 + i,
            creadorId: ADMIN,
        });
        idsSorteos.push(r.sorteo.id);
    }
    const paginasSorteos = await seguirPantalla("paneladmin_cfg_sorteos", { guildId: gSorteos });
    await guardarExtremos("1357-11-sorteos-21", "Panel admin · 21 sorteos activos", paginasSorteos);
    const idSorteo = idsSorteos[0];
    const confirmar = await boton(
        "1357-12-sorteos-confirmar-cancelar",
        "Panel admin · Sorteos: confirmación al cancelar",
        gSorteos,
        `paneladmin_cfg_sorteos_cancel_${idSorteo}`,
    );
    const idConfirmar = idsDePayload(confirmar).find((id) => id.startsWith("paneladmin_cfg_sorteos_cancelok_"));
    await boton("1357-13-sorteos-cancelado", "Panel admin · Sorteo cancelado y vuelta a la lista", gSorteos, idConfirmar);
}

function interaccion1358(guildId, extra = {}) {
    const guild = {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
    return interaccion({ guildId, guild, ...extra });
}

async function guardarPanel1358() {
    const base = "g-muestra-1358";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1358(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };

    const gMod = `${base}-moderacion`;
    await boton("1358-01-moderacion-sin-strikes", "Panel admin · Moderación sin strikes", gMod, "paneladmin_mod_home");
    moderacion.avisar({ guildId: gMod, userId: "111111111111111111", staffId: ADMIN, motivo: "Spam repetido en el general" });
    moderacion.avisar({ guildId: gMod, userId: "111111111111111111", staffId: ADMIN, motivo: "Insultos en el chat de voz" });
    moderacion.avisar({ guildId: gMod, userId: "222222222222222222", staffId: ADMIN, motivo: "Publicidad de otro servidor" });
    await boton("1358-02-moderacion-filas", "Panel admin · Moderación por filas", gMod, "paneladmin_mod_home");
    await boton("1358-03-moderacion-persona", "Panel admin · Strikes de una persona", gMod, "paneladmin_mod_ver_111111111111111111");
    await boton(
        "1358-04-moderacion-confirmar-limpiar",
        "Panel admin · Confirmación de limpiar strikes",
        gMod,
        "paneladmin_mod_limpiar_111111111111111111",
    );

    const gRoles = `${base}-roles`;
    const guildRoles = {
        id: gRoles,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: {
            cache: new Map([
                ["rol-vip", { id: "rol-vip", name: "VIP del bosque", position: 5 }],
                ["rol-artista", { id: "rol-artista", name: "Artista", position: 4 }],
            ]),
            fetch: async () => null,
        },
        channels: { cache: new Map(), fetch: async () => null },
    };
    guildRoles.members.cache.set("111111111111111111", { displayName: "Gnome" });
    guildRoles.members.cache.set("333333333333333333", { displayName: "Trasgo" });
    const rtemp1 = rolesTemporales.registrar({
        guildId: gRoles,
        userId: "111111111111111111",
        roleId: "rol-vip",
        porId: ADMIN,
        dias: 7,
    });
    rolesTemporales.registrar({ guildId: gRoles, userId: "333333333333333333", roleId: "rol-artista", porId: ADMIN, dias: 15 });
    await boton("1358-05-roles-temporales-filas", "Panel admin · Roles temporales por filas", gRoles, "paneladmin_rtemp_home", {
        guild: guildRoles,
    });
    await boton(
        "1358-06-roles-temporales-detalle",
        "Panel admin · Detalle de un rol temporal",
        gRoles,
        `paneladmin_rtemp_ver_${rtemp1.id}`,
        {
            guild: guildRoles,
        },
    );
    await boton(
        "1358-07-roles-temporales-confirmar-quitar",
        "Panel admin · Confirmación de quitar rol temporal",
        gRoles,
        `paneladmin_rtemp_quitar_${rtemp1.id}`,
        { guild: guildRoles },
    );

    const gCal = `${base}-calendario`;
    guildSettings.setManySettings(gCal, { "calendario.canal": "444444444444444444", "calendario.recordatorio_min": 30 });
    calendario.crearManual({ guildId: gCal, titulo: "Nochevieja en el bosque", fecha: "31/12/2099 22:00", porId: ADMIN });
    calendario.crearManual({ guildId: gCal, titulo: "Torneo de disfraces", fecha: "15/11/2099 18:30", porId: ADMIN });
    await boton("1358-08-calendario-filas", "Panel admin · Calendario por filas", gCal, "paneladmin_cal_home");
    const [evento] = calendario.manualesProximos(gCal);
    await boton(
        "1358-09-calendario-confirmar-borrar",
        "Panel admin · Confirmación de borrar evento",
        gCal,
        `paneladmin_cal_borrar_${evento.id}_p_0`,
    );
    const gCalRoto = `${base}-calendario-roto`;
    db.prepare("INSERT INTO calendario_eventos (guildId, titulo, inicio, creadoPor, creado) VALUES (?, ?, ?, ?, ?)").run(
        gCalRoto,
        "Evento con fecha antigua rota",
        "no-es-fecha",
        ADMIN,
        Date.now(),
    );
    await boton(
        "1358-10-calendario-fecha-invalida",
        "Panel admin · Calendario con un evento sin fecha válida",
        gCalRoto,
        "paneladmin_cal_home",
    );

    const gElec = `${base}-elecciones`;
    await boton("1358-11-elecciones-sin-eleccion", "Panel admin · Elecciones sin ninguna en marcha", gElec, "paneladmin_elec_home");
    const gMandato = `${base}-elecciones-mandato`;
    const ahora = Date.now();
    db.prepare(
        `INSERT INTO elecciones (guildId, estado, creada_por, creada_en, fase_inicio, fase_fin, presidenteId)
         VALUES (?, 'mandato', ?, ?, ?, ?, ?)`,
    ).run(gMandato, ADMIN, ahora, ahora, ahora + 5 * DIA, "111111111111111111");
    await boton("1358-12-elecciones-mandato", "Panel admin · Elecciones en mandato", gMandato, "paneladmin_elec_home");
    await boton(
        "1358-13-elecciones-confirmar-cancelar",
        "Panel admin · Confirmación de cancelar elecciones",
        gMandato,
        "paneladmin_elec_confirmar_cancelar",
    );
}

async function guardarPanel1359() {
    panelStats.opciones.ahora = () => AHORA;
    const base = "g-muestra-1359";
    const boton = async (archivo, nombre, guildId, customId, extra = {}) => {
        const it = interaccion1358(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const gMensajes = `${base}-mensajes`;
    for (let i = 0; i < 7; i++) {
        estadisticasSistema.contar(gMensajes, "mensajes", 90 + i * 17, AHORA - i * DIA);
        estadisticasSistema.contar(gMensajes, "mensajes", 55 + i * 9, AHORA - i * DIA - 7 * DIA);
    }
    panelStats._vaciarCache();
    limpiarCachesImagen();
    await boton(
        "1359-01-estadisticas-mensajes",
        "Panel admin · Estadísticas del servidor con el diseño nuevo",
        gMensajes,
        "paneladmin_stats_home",
    );
    const gComandos = `${base}-comandos`;
    for (let i = 0; i < 90; i++) {
        const dia = AHORA - i * DIA;
        usoComandos.registrar(gComandos, "perfil", true, dia);
        usoComandos.registrar(gComandos, "tienda", i % 4 !== 0, dia);
        if (i % 3 === 0) usoComandos.registrar(gComandos, "casino", false, dia);
    }
    await boton(
        "1359-02-estadisticas-comandos-90",
        "Panel admin · Estadísticas de comandos de 90 días",
        gComandos,
        "paneladmin_stats_ver_comandos_90",
    );
    const gVacio = `${base}-vacio`;
    await boton(
        "1359-03-estadisticas-sin-datos",
        "Panel admin · Estadísticas de una métrica sin datos",
        gVacio,
        "paneladmin_stats_ver_apuestas_30",
    );
    const renderOriginal = panelStats.opciones.render;
    panelStats.opciones.render = () => {
        throw new Error("resvg caído");
    };
    panelStats._vaciarCache();
    await boton(
        "1359-04-estadisticas-sin-grafica",
        "Panel admin · Estadísticas sin gráfica (falla el dibujo)",
        gMensajes,
        "paneladmin_stats_ver_mensajes_30",
    );
    panelStats.opciones.render = renderOriginal;
    panelStats._vaciarCache();
    const cabeceraOriginal = dibujoAdmin.renderizarCabecera;
    dibujoAdmin.renderizarCabecera = async () => {
        throw new Error("resvg caído");
    };
    limpiarCachesImagen();
    try {
        await boton(
            "1359-05-estadisticas-sin-cabecera",
            "Panel admin · Estadísticas sin cabecera (falla el dibujo)",
            `${base}-sin-cabecera`,
            "paneladmin_stats_home",
        );
    } finally {
        dibujoAdmin.renderizarCabecera = cabeceraOriginal;
    }
}

function interaccion1360(guildId, extra = {}) {
    return interaccion({
        guildId,
        guild: {
            id: guildId,
            name: "Bosque Encantado",
            members: { cache: new Map(), fetch: async () => null },
            roles: { cache: new Map() },
            channels: { cache: new Map(), fetch: async () => null },
        },
        ...extra,
    });
}

async function guardarPanel1360() {
    const g = "g-muestra-1360";
    const boton = async (archivo, nombre, customId, extra = {}) => {
        const it = interaccion1360(g, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const limpiarCatalogo = () => {
        for (const tabla of ["inventario", "mercado_ofertas", "tienda", "objeto"]) db.prepare(`DELETE FROM ${tabla}`).run();
    };
    const objeto = (nombre, extra = {}) =>
        db
            .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, unico, efecto) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .run(
                nombre,
                extra.descripcion ?? "Una descripción de muestra.",
                extra.tipo ?? "consumible",
                extra.categoria ?? "provisiones",
                extra.rareza ?? "común",
                extra.unico ?? 0,
                extra.efecto ?? null,
            ).lastInsertRowid;
    const venta = (id, precio, extra = {}) =>
        db
            .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, ?, ?, ?, ?, ?)")
            .run(id, precio, extra.stock ?? null, extra.descuento ?? 0, extra.oferta_inicio ?? null, extra.oferta_fin ?? null)
            .lastInsertRowid;

    const ahora = Date.now();
    limpiarCatalogo();
    limpiarCachesImagen();
    const espada = objeto("Espada del Alba", {
        descripcion: "Acero forjado en el bosque. +10 % de daño en retos.",
        tipo: "arma",
        categoria: "armas",
        rareza: "raro",
        efecto: "mensaje:¡La espada brilla!",
    });
    const escudo = objeto("Escudo del robledal", { descripcion: "Robusto y pesado.", tipo: "armadura", rareza: "épico" });
    const pocion = objeto("Poción roja", { descripcion: "Cura heridas leves.", tipo: "consumible", rareza: "común" });
    const corona = objeto("Corona de musgo", { descripcion: "Un trofeo muy codiciado.", tipo: "rol", rareza: "legendario", unico: 1 });
    venta(espada, 1500, { stock: 4, descuento: 20, oferta_inicio: ahora - 60000, oferta_fin: ahora + 3600000 });
    venta(escudo, 800, { stock: 2 });
    venta(pocion, 20);
    venta(corona, 3000, { stock: 0 });
    for (let i = 0; i < 4; i++) venta(objeto(`Objeto extra ${i + 1}`, { rareza: i % 2 ? "raro" : "común" }), 50 + i * 25, { stock: 1 });

    await boton("1360-01-catalogo-lista", "Panel admin · Catálogo por filas con Abrir ▸", "paneladmin_cat_home");
    await boton("1360-02-catalogo-lista-pagina-2", "Panel admin · Catálogo por filas (página 2)", "paneladmin_cat_p_1");
    await boton("1360-03-catalogo-ficha", "Panel admin · Ficha dibujada de un objeto", `paneladmin_cat_ver_${espada}`);
    await boton("1360-04-catalogo-ficha-agotado", "Panel admin · Ficha de un objeto agotado (stock 0)", `paneladmin_cat_ver_${corona}`);
    await boton(
        "1360-05-catalogo-confirmar-eliminar",
        "Panel admin · Confirmación de eliminar un objeto",
        `paneladmin_cat_eliminar_${escudo}`,
    );
    await boton(
        "1360-06-catalogo-eliminar-bloqueado",
        "Panel admin · Eliminar bloqueado (está a la venta)",
        `paneladmin_cat_eliminarok_${escudo}`,
    );
    const larga = "INICIO " + "palabra ".repeat(420) + " FIN";
    const largo = objeto("Objeto de descripción larguísima", {
        descripcion: larga,
        tipo: "consumible",
        rareza: "raro",
    });
    venta(largo, 333, { stock: 1 });
    limpiarCachesImagen();
    await boton("1360-07-catalogo-ficha-larga-p1", "Panel admin · Ficha larga (página 1)", `paneladmin_cat_ver_${largo}`);
    await boton("1360-08-catalogo-ficha-larga-p2", "Panel admin · Ficha larga (página 2)", `paneladmin_cat_ficha_pag_${largo}_1`);
    const renderObjeto = dibujoTienda.renderizarObjeto;
    dibujoTienda.renderizarObjeto = async () => {
        throw new Error("resvg caído");
    };
    limpiarCachesImagen();
    try {
        await boton(
            "1360-09-catalogo-ficha-sin-dibujo",
            "Panel admin · Ficha sin dibujo (falla el dibujo, sale en texto)",
            `paneladmin_cat_ver_${espada}`,
        );
    } finally {
        dibujoTienda.renderizarObjeto = renderObjeto;
        limpiarCachesImagen();
    }
    await boton("1360-10-catalogo-inexistente", "Panel admin · Objeto que ya no existe", "paneladmin_cat_ver_999999");
    const borrable = objeto("Objeto para borrar", {
        descripcion: "No está a la venta ni en ningún inventario.",
        tipo: "consumible",
        rareza: "común",
    });
    await boton(
        "1360-11-catalogo-eliminar-hecho",
        "Panel admin · Objeto eliminado y vuelta a la página",
        `paneladmin_cat_eliminarok_${borrable}`,
    );
    limpiarCatalogo();
    limpiarCachesImagen();
    await boton("1360-12-catalogo-vacio", "Panel admin · Catálogo vacío", "paneladmin_cat_home");
}

async function guardarPanel1361() {
    const g = "g-muestra-1361";
    const pulsar = async (customId) => {
        const it = interaccion1360(g, { customId });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId) => {
        const payload = await pulsar(customId);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const modal = async (archivo, nombre, customId, valores) => {
        const it = interaccion1360(g, { customId, fields: { getTextInputValue: (c) => valores[c] ?? "" } });
        await paneladmin.handleModal(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const seguir = async (primerId) => {
        const paginas = [];
        let id = primerId;
        for (let i = 0; i < 60 && id; i++) {
            const payload = await pulsar(id);
            paginas.push(payload);
            id = siguientePagina(payload);
        }
        return paginas;
    };
    const limpiarTodo = () => {
        for (const tabla of ["codigos_canjes", "codigos", "tienda_deseos", "mercado_ofertas", "inventario", "tienda", "objeto"])
            db.prepare(`DELETE FROM ${tabla}`).run();
        limpiarCachesImagen();
    };
    const objeto = (nombre, extra = {}) =>
        db
            .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, unico, efecto) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .run(
                nombre,
                extra.descripcion ?? "Una descripción de muestra.",
                extra.tipo ?? "consumible",
                extra.categoria ?? "provisiones",
                extra.rareza ?? "común",
                extra.unico ?? 0,
                extra.efecto ?? null,
            ).lastInsertRowid;
    const venta = (id, precio, extra = {}) =>
        db
            .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, ?, ?, ?, ?, ?)")
            .run(id, precio, extra.stock ?? null, extra.descuento ?? 0, extra.oferta_inicio ?? null, extra.oferta_fin ?? null);
    const codigo = (cod, extra = {}) =>
        db
            .prepare(
                "INSERT INTO codigos (codigo, monedas, objetoId, usos_max, usos, caduca, activo, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            )
            .run(
                cod,
                extra.monedas ?? 100,
                extra.objetoId ?? null,
                extra.usosMax ?? 1,
                extra.usos ?? 0,
                extra.caduca ?? null,
                extra.activo ?? 1,
                extra.creado ?? Date.now(),
            );

    // 🏷️ Ofertas: activa, programada, caducada y sin oferta, más dos páginas y resultados de guardar/quitar/error.
    limpiarTodo();
    const ahora = Date.now();
    const espada = objeto("Espada del Alba", { tipo: "arma", rareza: "raro" });
    const escudo = objeto("Escudo del robledal", { tipo: "armadura", rareza: "épico" });
    const pocion = objeto("Poción roja");
    const mapa = objeto("Mapa del bosque");
    venta(espada, 1500, { stock: 4, descuento: 20, oferta_inicio: ahora - 60000, oferta_fin: ahora + 3600000 });
    venta(escudo, 800, { stock: 2, descuento: 10, oferta_inicio: ahora + 3600000, oferta_fin: ahora + 7200000 });
    venta(pocion, 20, { descuento: 15, oferta_inicio: ahora - 7200000, oferta_fin: ahora - 3600000 });
    venta(mapa, 300, { descuento: 0 });
    for (let i = 0; i < 4; i++) venta(objeto(`Objeto extra ${i + 1}`), 50 + i * 25, { stock: 1 });
    limpiarCachesImagen();
    await boton(
        "1361-01-ofertas-filas-p1",
        "Panel admin · Ofertas temporales por filas (activa, programada, caducada y sin oferta)",
        "paneladmin_cat_oferta",
    );
    await boton("1361-02-ofertas-filas-p2", "Panel admin · Ofertas temporales (página 2)", "paneladmin_cat_ofertas_p_1");
    await modal(
        "1361-03-ficha-oferta-guardada",
        "Panel admin · Oferta guardada desde la ficha (vuelve a la ficha)",
        "paneladmin_cat_oferta_modal",
        {
            id: String(espada),
            descuento: "30",
            inicio: "",
            fin: "",
        },
    );
    await modal("1361-04-ficha-oferta-quitada", "Panel admin · Oferta quitada con descuento 0", "paneladmin_cat_oferta_modal", {
        id: String(espada),
        descuento: "0",
        inicio: "",
        fin: "",
    });
    await modal(
        "1361-05-oferta-error-fecha",
        "Panel admin · Oferta con fecha no válida (error con vuelta a la ficha)",
        "paneladmin_cat_oferta_modal",
        {
            id: String(espada),
            descuento: "10",
            inicio: "31/02/2027",
            fin: "",
        },
    );
    limpiarTodo();
    await boton("1361-06-ofertas-vacia", "Panel admin · Ofertas sin objetos a la venta", "paneladmin_cat_oferta");

    // 💱 Precios y recompra: filas con estados, guardado y error de rango.
    const gPrecios = "g-muestra-1361-precios";
    guildSettings.setManySettings(gPrecios, {
        "tienda.recompra_pct": 50,
        "tienda.subida_pct": 0,
        "tienda.recuperacion_pct": 2,
        "tienda.tope_pct": 25,
    });
    const botonPrecios = async (archivo, nombre, customId) => {
        const it = interaccion1360(gPrecios, { customId });
        await paneladmin.handleButton(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply));
    };
    const modalPrecios = async (archivo, nombre, valores) => {
        const it = interaccion1360(gPrecios, {
            customId: "paneladmin_cat_precios_modal",
            fields: { getTextInputValue: (c) => valores[c] ?? "" },
        });
        await paneladmin.handleModal(it.client, it);
        await guardarPantalla(archivo, nombre, ultimo(it.editReply) || ultimo(it.reply));
    };
    await botonPrecios(
        "1361-07-precios-filas",
        "Panel admin · Precios y recompra por filas con su estado y botón",
        "paneladmin_cat_precios",
    );
    await modalPrecios("1361-08-precios-guardados", "Panel admin · Precios guardados con aviso y vuelta a precios", {
        recompra: "40",
        subida: "5",
        recuperacion: "1",
        tope: "150",
    });
    await modalPrecios("1361-09-precios-error", "Panel admin · Precios con valor fuera de rango (error con vuelta)", {
        recompra: "40",
        subida: "-1",
        recuperacion: "1",
        tope: "150",
    });

    // 🎟️ Códigos: estados, desactivar, crear, error de fecha, vacío y lista larga paginada.
    limpiarTodo();
    const amuleto = objeto("Amuleto de la suerte");
    codigo("ACTIVO", { monedas: 100, usosMax: 5 });
    codigo("CADUCADO", { monedas: 50, usosMax: 2, caduca: ahora + 3600000 });
    codigo("AGOTADO", { monedas: 25, usosMax: 1, usos: 1 });
    codigo("APAGADO", { monedas: 10, activo: 0 });
    codigo("PREMIO", { monedas: 0, objetoId: amuleto, usosMax: 3, creado: ahora + 1000 });
    db.prepare("UPDATE codigos SET caduca = ? WHERE codigo = 'CADUCADO'").run(ahora - 1000);
    await boton(
        "1361-10-codigos-estados",
        "Panel admin · Códigos por filas (activo, caducado, agotado y desactivado)",
        "paneladmin_cat_codigos",
    );
    await modal("1361-11-codigos-desactivado", "Panel admin · Código desactivado con aviso", "paneladmin_cat_codigo_off_modal", {
        codigo: "ACTIVO",
    });
    await modal("1361-12-codigos-creado", "Panel admin · Código creado con fecha en hora de Madrid", "paneladmin_cat_codigo_crear_modal", {
        codigo: "BIENVENIDA",
        monedas: "200",
        objeto: "",
        usos: "1",
        caduca: "31/12/2027 23:59",
    });
    await modal(
        "1361-13-codigos-error-fecha",
        "Panel admin · Crear código con fecha no válida (error con vuelta)",
        "paneladmin_cat_codigo_crear_modal",
        {
            codigo: "MALA",
            monedas: "10",
            objeto: "",
            usos: "1",
            caduca: "31/02/2027",
        },
    );
    limpiarTodo();
    await boton("1361-14-codigos-vacio", "Panel admin · Códigos sin ninguno creado", "paneladmin_cat_codigos");
    const nombreLargo = "Objeto de premio " + "p".repeat(70);
    const premio = objeto(nombreLargo);
    for (let i = 0; i < 15; i++)
        codigo(`C${String(i).padStart(4, "0")}`, { monedas: 1000 + i, objetoId: premio, usosMax: 20, creado: ahora + i });
    const paginasCodigos = await seguir("paneladmin_cat_codigos");
    await guardarExtremos("1361-15-codigos-largos", "Panel admin · Códigos con 15 premios largos", paginasCodigos);
}

async function guardarPanel1362() {
    const liquidacion = require("../src/systems/apuestas/liquidacion");
    const enviosApuestas = require("../src/discord/envios/apuestas");
    const retos = require("../src/juegos/retos/retos");
    const g = "g-muestra-1362";
    const gVacio = "g-muestra-1362-vacio";
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const seguir = async (primerId, guildId = g) => {
        const paginas = [];
        let id = primerId;
        for (let i = 0; i < 30 && id; i++) {
            const payload = await pulsar(guildId, id);
            paginas.push(payload);
            id = siguientePagina(payload);
        }
        return paginas;
    };
    const limpiar = () => {
        for (const tabla of ["quiniela_apuestas", "quiniela_partidos", "quinielas", "apuestas_usuario", "apuestas_partidos"])
            db.prepare(`DELETE FROM ${tabla}`).run();
    };
    const partido = (matchId, deporte, extra = {}) =>
        db
            .prepare(
                "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, ?, ?, 2, 3, 4)",
            )
            .run(
                matchId,
                extra.home ?? `Local ${matchId}`,
                extra.away ?? `Visitante ${matchId}`,
                extra.start ?? new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
                extra.estado ?? "abierto",
                deporte,
            );
    const apostar = (userId, matchId, cantidad = 100) =>
        db
            .prepare("INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', ?, 2, 0)")
            .run(userId, matchId, cantidad);
    const quiniela = (deporte, jornada, bote = 0) => {
        const id = Number(
            db
                .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES (?, ?, 'abierta', ?)")
                .run(deporte, jornada, new Date().toISOString()).lastInsertRowid,
        );
        if (bote > 0) {
            db.prepare(
                "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, creada_en) VALUES (?, ?, '1111111111', ?, ?)",
            ).run(id, `q-u-${id}`, bote, new Date().toISOString());
        }
        return id;
    };
    const resumen = (extra = {}) => ({
        pagadas: 14,
        fallidas: 9,
        total: 23,
        partidosProcesados: { laliga: 3, premier: 1 },
        quinielasCerradas: 1,
        premiosQuiniela: 4500,
        caducados: 1,
        reembolsos: 2,
        pagos: [],
        partidos: [
            {
                deporte: "laliga",
                home: "Betis",
                away: "Sevilla",
                marcador: "2-1",
                apostantes: 5,
                ganadores: ["111111111111111111", "222222222222222222"],
                repartido: 2100,
            },
            {
                deporte: "premier",
                home: "Arsenal",
                away: "Chelsea",
                marcador: "1-1",
                apostantes: 3,
                ganadores: [],
                repartido: 0,
            },
        ],
        quinielas: [
            {
                deporte: "laliga",
                jornada: "Jornada 12",
                jugadores: 8,
                minimo: 5,
                maxAciertos: 8,
                partidos: 10,
                ganadores: ["111111111111111111"],
                premioUnitario: 4500,
            },
        ],
        retos: [],
        retosCerrados: [],
        ...extra,
    });

    limpiar();
    guildSettings.setManySettings(g, {
        "apuestas.canal_resultados": "123456789012345678",
        "apuestas.recordatorio": true,
        "apuestas.recordatorio_min": 30,
        "apuestas.recordatorio_quiniela_horas": 3,
        "apuestas.destacado": true,
        "apuestas.tope_diario": 20000,
        "apuestas.max_partido": 500,
        "liga.premio_1": 1500,
        "liga.premio_2": 700,
        "liga.premio_3": 300,
    });
    partido("m1", "laliga");
    partido("m2", "laliga");
    partido("m3", "premier");
    partido("m4", "champions");
    partido("m5", "laliga", { estado: "caducado", start: new Date(Date.now() - 24 * 3600 * 1000).toISOString() });
    apostar("u1", "m1", 200);
    apostar("u2", "m1", 150);
    apostar("u3", "m2", 300);
    apostar("u4", "m3", 400);
    apostar("u5", "m4", 250);
    quiniela("laliga", "Jornada 12", 1200);
    quiniela("premier", "Jornada 12", 800);
    await boton("1362-01-apuestas-home", "Panel admin · Apuestas por secciones con resumen y una fila por acción", "paneladmin_apu_home");

    limpiar();
    await boton(
        "1362-02-apuestas-sin-partidos",
        "Panel admin · Apuestas sin partidos ni quinielas (resumen vacío)",
        "paneladmin_apu_home",
        gVacio,
    );

    const paginasCrear = await seguir("paneladmin_apu_crear", g);
    await guardarExtremos("1362-03-crear-quiniela", "Panel admin · Crear quiniela: los 7 deportes en filas", paginasCrear);

    guildSettings.setSetting(g, "apuestas.canal_resultados", "123456789012345678");
    await boton("1362-04-avisos", "Panel admin · Avisos de apuestas con canal, recordatorio y destacado", "paneladmin_apu_avisos");
    const gSinCanal = "g-muestra-1362-sin-canal";
    guildSettings.setManySettings(gSinCanal, { "apuestas.canal_resultados": "", "apuestas.destacado": false });
    await boton(
        "1362-05-avisos-sin-canal",
        "Panel admin · Avisos de apuestas sin canal de resultados (No publicar deshabilitado)",
        "paneladmin_apu_avisos",
        gSinCanal,
    );

    const liquidarOriginal = liquidacion.liquidarApuestas;
    const avisarOriginal = enviosApuestas.avisarGanadores;
    const anunciarOriginal = enviosApuestas.anunciarResultados;
    const retosOriginal = retos.actualizarMensajes;
    enviosApuestas.avisarGanadores = async () => {};
    enviosApuestas.anunciarResultados = async () => {};
    retos.actualizarMensajes = async () => {};
    try {
        liquidacion.liquidarApuestas = async () => resumen();
        await boton("1362-06-liquidar-resultado", "Panel admin · Resultado de liquidar ahora en V2 con vuelta", "paneladmin_apu_liquidar");

        liquidacion.liquidarApuestas = async () => null;
        await boton("1362-07-liquidar-en-curso", "Panel admin · Liquidar ahora con otra liquidación en marcha", "paneladmin_apu_liquidar");

        liquidacion.liquidarApuestas = async () => {
            throw new Error("Falta ODDS_API_KEY en .env");
        };
        await boton("1362-08-liquidar-error", "Panel admin · Liquidar ahora con error de la Odds API", "paneladmin_apu_liquidar");
    } finally {
        liquidacion.liquidarApuestas = liquidarOriginal;
        enviosApuestas.avisarGanadores = avisarOriginal;
        enviosApuestas.anunciarResultados = anunciarOriginal;
        retos.actualizarMensajes = retosOriginal;
    }
}

function selectorDePayload(payload) {
    const j = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
    const hallar = (nodo) => {
        if (!nodo || typeof nodo !== "object") return null;
        if (nodo.type === 3) return nodo;
        for (const hijo of Array.isArray(nodo.components) ? nodo.components : []) {
            const hallado = hallar(hijo);
            if (hallado) return hallado;
        }
        if (nodo.accessory) return hallar(nodo.accessory);
        return null;
    };
    for (const c of Array.isArray(j.components) ? j.components : []) {
        const hallado = hallar(c);
        if (hallado) return hallado;
    }
    return null;
}

async function guardarPanel1363() {
    const tautulli = require("../src/services/tautulliClient");
    const plexTrofeos = require("../src/systems/plexTrofeos");
    const g = "g-muestra-1363";
    const gVacio = "g-muestra-1363-vacio";
    const gCien = "g-muestra-1363-cien";
    const gTrofeos = "g-muestra-1363-trofeos";
    const gRes = "g-muestra-1363-resenas";
    const { addAllowedChannel } = tautulli;
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        if (extra.guild) it.guild = extra.guild;
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const seguir = async (primerId, guildId = g) => {
        const paginas = [];
        let id = primerId;
        for (let i = 0; i < 30 && id; i++) {
            const payload = await pulsar(guildId, id);
            paginas.push(payload);
            id = siguientePagina(payload);
        }
        return paginas;
    };
    const menu = async (guildId, customId, values, extra = {}) => {
        const it = interaccion1360(guildId, { customId, values, ...extra });
        if (extra.guild) it.guild = extra.guild;
        await paneladmin.handleStringSelect(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const formulario = async (guildId, customId, valores, extra = {}) => {
        const it = interaccion1360(guildId, {
            customId,
            fields: { getTextInputValue: (k) => valores[k] ?? "" },
            ...extra,
        });
        if (extra.guild) it.guild = extra.guild;
        await paneladmin.handleModal(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };

    guildSettings.setManySettings(g, {
        "plex.tautulli_url": "http://tautulli.local:8181",
        "plex.novedades_channel_id": "111111111111111111",
        "plex.ranking_canal": "222222222222222222",
        "plex.importacion_pct": 50,
        "plex.rol_gordos_1": "333333333333333333",
        "plex.rol_gordos_5": "444444444444444444",
    });
    addAllowedChannel(g, "555555555555555555", "general");
    addAllowedChannel(g, "666666666666666666", "cine");
    plexLinks.setLink(g, "700000000000000001", "1", "AnaPlex");
    plexLinks.setLink(g, "700000000000000002", "2", "LuisPlex");
    plexLinks.setLink(g, "700000000000000003", "3", "MartaPlex");
    const ahora = Math.floor(Date.now() / 1000);
    // ultimo_inicio va en segundos (unix) y ultima_sync y biblioteca_revisada en milisegundos.
    db.prepare("INSERT OR REPLACE INTO plex_sync (guildId, ultimo_inicio, ultima_sync, biblioteca_revisada) VALUES (?, ?, ?, ?)").run(
        g,
        ahora - 60,
        Date.now() - 60 * 1000,
        Date.now() - 120 * 1000,
    );
    const reproducion = db.prepare(
        `INSERT INTO plex_reproducciones (guildId, id, tautulliUserId, tipo, rating_key, serie_key, titulo, serie, temporada, episodio,
            inicio, segundos, porcentaje, visto, audio, subs, idioma_revisado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 100, 1, ?, ?, 1)`,
    );
    const semana = require("../src/systems/plexRankingSemanal").semanaAnterior();
    const inicioSemana = Math.floor(Date.parse(`${semana.lunes}T20:00:00Z`) / 1000);
    reproducion.run(g, 1, "1", "episode", "ep-1", "serie-1", "Piloto", "Una serie", 1, 1, inicioSemana, 7200, "en", "es");
    reproducion.run(g, 2, "1", "episode", "ep-2", "serie-1", "Segundo", "Una serie", 1, 2, inicioSemana + 3600, 5400, "en", "es");
    reproducion.run(g, 3, "2", "movie", "peli-1", null, "Dune", null, null, null, inicioSemana + 7200, 9000, "es", "no");
    reproducion.run(g, 4, "3", "movie", "peli-2", null, "Interstellar", null, null, null, ahora - 3600, 3600, "en", "no");
    const ficha = db.prepare(
        "INSERT OR REPLACE INTO plex_fichas (guildId, rating_key, tipo, titulo, actualizada, encontrada, section_id, biblioteca) VALUES (?, ?, ?, ?, ?, 1, '1', 'Películas')",
    );
    ficha.run(g, "peli-1", "movie", "Dune", Date.now());
    ficha.run(g, "peli-2", "movie", "Interstellar", Date.now());
    ficha.run(g, "peli-3", "movie", "Origen", Date.now());
    plexTrofeos.crearAdmin(g, { nombre: "Nolanista", condicion: "director:Christopher Nolan", recompensa: "1500" }, ADMIN);
    plexTrofeos.crearAdmin(
        g,
        { nombre: "Maratón de terror", condicion: "genero:Terror 20", recompensa: "800", dificultad: "facil" },
        ADMIN,
    );

    await boton("1363-01-plex-home", "Panel admin · Plex: portada con una fila por cosa y su botón", "paneladmin_plex_home");
    await boton(
        "1363-02-plex-vinculos",
        "Panel admin · Plex: vínculos paginados con Vincular, Quitar y Resincronizar",
        "paneladmin_plex_vinculos",
    );
    await boton("1363-03-plex-canales", "Panel admin · Plex: canales de novedades, ranking y permitidos", "paneladmin_plex_canales");
    db.prepare("DELETE FROM plex_links WHERE guildId = ?").run(gVacio);
    await boton("1363-04-plex-home-sin-vinculos", "Panel admin · Plex sin vínculos ni canales permitidos", "paneladmin_plex_home", gVacio);
    for (let i = 0; i < 100; i++) {
        const nombre = (`Plex ${String(i + 1).padStart(3, "0")} ` + "p".repeat(70)).slice(0, 100);
        plexLinks.setLink(gCien, String(700000000000001000n + BigInt(i)), String(i + 1), nombre);
    }
    await guardarExtremos(
        "1363-05-plex-vinculos-100",
        "Panel admin · Plex con 100 vínculos",
        await seguir("paneladmin_plex_vinculos", gCien),
    );

    await boton("1363-06-trofeos", "Panel admin · Trofeos de Plex: contadores y acciones en bloques", "paneladmin_plex_trofeos");
    for (let i = 0; i < 25; i++) {
        plexTrofeos.crearAdmin(
            gTrofeos,
            {
                nombre: `Trofeo administrado ${String(i + 1).padStart(2, "0")}`,
                condicion: `genero:Ciencia ficción ${i + 1}`,
                recompensa: "5000",
                dificultad: i % 3 === 0 ? "gordo" : "normal",
            },
            ADMIN,
        );
    }
    await guardarExtremos("1363-07-trofeos-25", "Panel admin · Trofeos con 25 de admin", await seguir("paneladmin_plex_trofeos", gTrofeos));
    const selector = await boton(
        "1363-08-trofeo-borrar",
        "Panel admin · Selector de trofeo a borrar (25 por página)",
        "paneladmin_plex_trofeo_borrar",
        gTrofeos,
    );
    const opcion = selectorDePayload(selector)?.options?.[0];
    const borrado = await menu(gTrofeos, "paneladmin_plex_trofeo_borrar_select", [opcion?.value ?? "x"]);
    await guardarPantalla("1363-09-trofeo-borrado", "Panel admin · Trofeo borrado con vuelta a Trofeos", borrado);

    await boton("1363-10-gordos", "Panel admin · Roles de Gordos del Plex en V2", "paneladmin_plex_gordos", g);
    await boton("1363-11-ranking", "Panel admin · Ranking semanal de Plex en V2", "paneladmin_plex_ranking", g);
    const getLibrariesOriginal = tautulli.getLibraries;
    tautulli.getLibraries = async () => [
        { section_id: 1, section_name: "Películas", section_type: "movie", count: 900 },
        { section_id: 2, section_name: "Series", section_type: "show", count: 120 },
        { section_id: 3, section_name: "Anime", section_type: "show", count: 40 },
    ];
    try {
        await boton("1363-12-anime-prompt", "Panel admin · Elegir bibliotecas de anime (prompt)", "paneladmin_plex_anime", g);
    } finally {
        tautulli.getLibraries = getLibrariesOriginal;
    }
    const payloadAnime = await menu(g, "paneladmin_plex_anime_select", ["3"]);
    await guardarPantalla("1363-13-anime-resultado", "Panel admin · Bibliotecas de anime guardadas con vuelta", payloadAnime);
    await boton("1363-14-idiomas", "Panel admin · Idiomas detectados en Plex", "paneladmin_plex_idiomas", g);

    guildSettings.setManySettings(gRes, {
        "plex.resenas_activo": true,
        "plex.resenas_max_dia": 4,
        "plex.resenas_min_votos": 3,
        "plex.resenas_canal": "777777777777777777",
    });
    const revisores = {};
    const resena = (i, extra = {}) => {
        const userId = `8000000000000${String(i).padStart(5, "0")}`;
        revisores[userId] = `Miembro ${String(i + 1).padStart(2, "0")}`;
        db.prepare(
            `INSERT INTO plex_resenas (guildId, userId, clave, tipo, titulo, anio, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en)
             VALUES (?, ?, 'peli:dune: parte dos|2024', 'movie', 'Dune: Parte dos', 2024, ?, ?, ?, 0, ?, ?, ?)`,
        ).run(
            gRes,
            userId,
            extra.nota ?? 8,
            extra.texto ?? "Una película enorme.",
            extra.spoilers ?? 0,
            extra.oculto ?? 0,
            1000 + i,
            1000 + i,
        );
    };
    resena(0, {
        texto: ("Una reseña larguísima sobre Dune: " + "me encantó cada plano del desierto. ".repeat(12)).slice(0, 500),
        oculto: 1,
        spoilers: 1,
    });
    for (let i = 1; i < 27; i++) resena(i, { nota: (i % 10) + 1 });
    await boton("1363-15-resenas", "Panel admin · Reseñas de Plex: avisos, rankings, feed y contadores", "paneladmin_plex_resenas", gRes);
    for (let i = 0; i < 27; i++) {
        const userId = `8000000000000${String(i).padStart(5, "0")}`;
        revisores[userId] = `Miembro ${String(i + 1).padStart(2, "0")}`;
    }
    const guildConMiembros = {
        ...interaccion1360(gRes).guild,
        members: { cache: new Map(Object.entries(revisores).map(([id, n]) => [id, { displayName: n }])), fetch: async () => null },
    };
    const picker = await formulario(
        gRes,
        "paneladmin_plex_resenas_borrar_modal",
        { titulo: "Dune: Parte dos", anio: "" },
        { guild: guildConMiembros },
    );
    await guardarPantalla("1363-16-resenas-selector", "Panel admin · Selector paginado de reseñas a borrar", picker);
    const token = selectorDePayload(picker)?.options?.[0]?.value;
    const confirmar = await menu(gRes, "paneladmin_plex_resenas_pick", [token], { guild: guildConMiembros });
    await guardarPantalla("1363-17-resenas-confirmar", "Panel admin · Confirmar borrado con el texto entero de la reseña", confirmar);
    const borrada = await pulsar(gRes, `paneladmin_plex_resenas_si_${token}`, { guild: guildConMiembros });
    await guardarPantalla("1363-18-resenas-borrada", "Panel admin · Reseña borrada con vuelta a Reseñas", borrada);

    const testOriginal = tautulli.testConnection;
    tautulli.testConnection = async () => ({ ok: false, error: "connect ECONNREFUSED 127.0.0.1:8181" });
    try {
        await boton("1363-19-test-tautulli-caido", "Panel admin · Test de conexión con Tautulli caído", "paneladmin_plex_test", g);
    } finally {
        tautulli.testConnection = testOriginal;
    }
}

async function guardarPanel1364() {
    const seerr = require("../src/services/seerrClient");
    const g = "g-muestra-1364";
    const gSinConfigurar = "g-muestra-1364-sin-configurar";
    const gLimiteCero = "g-muestra-1364-limite-cero";
    const gSinCanales = "g-muestra-1364-sin-canales";
    const gCien = "g-muestra-1364-cien";
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const selectCanal = async (guildId, values, canalId, nombreCanal) => {
        const it = interaccion1360(guildId, { customId: "paneladmin_seerr_channel_add_select", values });
        it.guild.channels.cache.set(canalId, { id: canalId, name: nombreCanal });
        await paneladmin.handleChannelSelect(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const modal = async (archivo, nombre, guildId, customId, valores) => {
        const it = interaccion1360(guildId, {
            customId,
            fields: {
                getTextInputValue: (k) => valores[k] ?? "",
                getSelectedChannels: (k) => (valores[k] ? new Map([[valores[k], {}]]) : new Map()),
            },
        });
        await paneladmin.handleModal(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const conTest = async (archivo, nombre, result, guildId = g) => {
        const original = seerr.testConnection;
        seerr.testConnection = async () => result;
        try {
            await boton(archivo, nombre, "paneladmin_seerr_test", guildId);
        } finally {
            seerr.testConnection = original;
        }
    };
    const seguir = async (primerId, guildId = g) => {
        const paginas = [];
        let id = primerId;
        for (let i = 0; i < 60 && id; i++) {
            const payload = await pulsar(guildId, id);
            paginas.push(payload);
            id = siguientePagina(payload);
        }
        return paginas;
    };

    guildSettings.setManySettings(g, {
        "seerr.url": "http://seerr.local:5055",
        "seerr.api_key": "clave-inventada-para-la-muestra",
        "seerr.daily_request_limit": 5,
        "seerr.avisar_disponible": true,
        "plex.novedades_channel_id": "111111111111111111",
    });
    seerr.addAllowedChannel(g, "222222222222222222", "cine");
    seerr.addAllowedChannel(g, "333333333333333333", "general");
    guildSettings.setManySettings(gLimiteCero, {
        "seerr.url": "http://seerr.local:5055",
        "seerr.api_key": "clave-inventada-para-la-muestra",
        "seerr.daily_request_limit": 0,
        "seerr.avisar_disponible": false,
    });
    guildSettings.setManySettings(gSinCanales, {
        "seerr.url": "http://seerr.local:5055",
        "seerr.api_key": "clave-inventada-para-la-muestra",
    });

    await boton("1364-01-seerr-home", "Panel admin · Seerr: portada con una fila por ajuste y su botón", "paneladmin_seerr_home");
    await boton(
        "1364-02-seerr-sin-configurar",
        "Panel admin · Seerr sin configurar y sin canales permitidos",
        "paneladmin_seerr_home",
        gSinConfigurar,
    );
    await boton(
        "1364-03-seerr-limite-0",
        "Panel admin · Seerr con límite diario 0 (sin límite) y avisos apagados",
        "paneladmin_seerr_home",
        gLimiteCero,
    );
    await boton(
        "1364-04-seerr-canales",
        "Panel admin · Seerr: subpantalla de canales con dos canales permitidos",
        "paneladmin_seerr_canales",
    );
    await boton(
        "1364-05-seerr-canales-sin-canales",
        "Panel admin · Seerr: canales sin ninguno en la lista (Quitar y Sin restricción deshabilitados)",
        "paneladmin_seerr_canales",
        gSinCanales,
    );
    await boton(
        "1364-06-seerr-canal-permitir-prompt",
        "Panel admin · Seerr: prompt para permitir un canal en V2",
        "paneladmin_seerr_channel_add",
    );
    const permitido = await selectCanal(g, ["444444444444444444"], "444444444444444444", "peticiones");
    await guardarPantalla("1364-07-seerr-canal-permitido", "Panel admin · Seerr: canal permitido con vuelta a Canales", permitido);

    await conTest("1364-08-seerr-test-ok", "Panel admin · Test de conexión con Seerr correcto", { ok: true, version: "2.1.0" });
    await conTest("1364-09-seerr-test-fallido", "Panel admin · Test de conexión con Seerr fallido (ECONNREFUSED)", {
        ok: false,
        error: "connect ECONNREFUSED 127.0.0.1:5055",
    });
    await conTest("1364-10-seerr-sin-respuesta", "Panel admin · Test de conexión con Seerr que no responde (timeout)", {
        ok: false,
        error: "timeout of 10000ms exceeded",
    });
    await conTest(
        "1364-11-seerr-sin-configurar-test",
        "Panel admin · Test de conexión con Seerr sin configurar",
        { ok: false, error: "Seerr no está configurado (falta SEERR_URL/SEERR_API_KEY)." },
        gSinConfigurar,
    );

    await modal(
        "1364-12-seerr-limite-guardado",
        "Panel admin · Seerr: límite diario guardado con vuelta",
        g,
        "paneladmin_seerr_limit_modal",
        {
            limit: "15",
        },
    );
    await modal("1364-13-seerr-limite-invalido", "Panel admin · Seerr: límite no válido con vuelta", g, "paneladmin_seerr_limit_modal", {
        limit: "abc",
    });
    await modal(
        "1364-14-seerr-quitar-canal",
        "Panel admin · Seerr: canal quitado de la lista con vuelta",
        g,
        "paneladmin_seerr_channel_remove_modal",
        {
            channel_id: "333333333333333333",
        },
    );
    await boton(
        "1364-15-seerr-sin-restriccion",
        "Panel admin · Seerr: sin restricción de canales con vuelta",
        "paneladmin_seerr_channel_clear",
    );
    await boton(
        "1364-16-seerr-avisos-apagados",
        "Panel admin · Seerr con los avisos apagados y el botón para encenderlos",
        "paneladmin_seerr_avisos",
    );

    for (let i = 0; i < 100; i++) {
        const id = String(300000000000000000n + BigInt(i));
        seerr.addAllowedChannel(gCien, id, `canal-${String(i).padStart(3, "0")}`);
    }
    await guardarExtremos(
        "1364-17-seerr-muchos-canales",
        "Panel admin · Seerr con 100 canales permitidos",
        await seguir("paneladmin_seerr_canales", gCien),
    );
    await boton(
        "1364-18-seerr-home-muchos-canales",
        "Panel admin · Seerr: portada que resume 100 canales permitidos",
        "paneladmin_seerr_home",
        gCien,
    );
}

async function guardarPanel1365() {
    const logger = require("../src/core/logger");
    const repo = require("../src/repositorios/sistema");
    const alertas = require("../src/systems/alertas");
    const latencias = require("../src/core/latencias");
    const gemini = require("../src/services/duende/gemini");
    const opencode = require("../src/services/llm/opencode");
    const g = "g-muestra-1365";
    const gAlertas = "g-muestra-1365-alertas";
    const gLargo = "g-muestra-1365-largo";
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g) => {
        const payload = await pulsar(guildId, customId);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const seleccionar = async (guildId, customId, values) => {
        const it = interaccion1360(guildId, { customId, values });
        await paneladmin.handleStringSelect(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };

    guildSettings.setManySettings(g, {
        "duende.model": "gemini-2.5-flash",
        "duende.allowed_channel_id": "444444444444444444",
        "cripto.cooldown_buy_sec": 30,
        "cripto.cooldown_sell_sec": 60,
        "cripto.fee_buy_pct": 1,
        "cripto.fee_sell_pct": 1,
        "tienda.enabled": true,
        "tienda.buy_cooldown_sec": 15,
        "tienda.daily_limit": 5,
        "logros.enabled": true,
        "logros.reward_multiplier": 2,
        "mantenimiento.activo": false,
    });
    await boton("1365-01-diagnostico", "Panel admin · 🩺 Diagnóstico por secciones con su estado", "paneladmin_sis_home");
    await boton("1365-10-alertas-resumen-vacio", "Panel admin · Vista previa del resumen semanal sin datos", "paneladmin_sis_resumen", g);

    const nivelOriginal = logger.getLogStats().level;
    const diagNivel = await seleccionar(g, "paneladmin_sis_log", ["debug"]);
    await guardarPantalla("1365-05-diagnostico-log-cambiado", "Panel admin · Nivel de log cambiado en caliente", diagNivel);
    logger.setLogLevel(nivelOriginal);

    guildSettings.setManySettings(gLargo, {
        "duende.model": `modelo-${"m".repeat(300)}`,
        "logros.disabled_categories": "categoria-muy-larga,".repeat(160),
    });
    const paginasLargo = [];
    let idPagina = "paneladmin_sis_home";
    for (let i = 0; i < 30 && idPagina; i++) {
        const payload = await pulsar(gLargo, idPagina);
        paginasLargo.push(payload);
        idPagina = siguientePagina(payload);
    }
    await guardarExtremos("1365-04-diagnostico-largo", "Panel admin · Diagnóstico con ajustes muy largos", paginasLargo);

    const usuariosOriginal = repo.usuariosDelBanco;
    repo.usuariosDelBanco = () => {
        throw new Error("database disk image is malformed");
    };
    try {
        await boton("1365-02-diagnostico-db-error", "Panel admin · Diagnóstico con la base de datos caída", "paneladmin_sis_home");
    } finally {
        repo.usuariosDelBanco = usuariosOriginal;
    }

    const statsOriginal = logger.getLogStats;
    logger.getLogStats = () => ({
        level: "info",
        consoleLevel: "off",
        error: 3,
        warn: 5,
        lastError: { at: Date.now(), scope: "Casino", message: `Fallo al pagar la apuesta: ${"detalle ".repeat(180)}` },
    });
    try {
        await boton("1365-03-diagnostico-ultimo-error", "Panel admin · Diagnóstico con un último error muy largo", "paneladmin_sis_home");
    } finally {
        logger.getLogStats = statsOriginal;
    }

    await boton("1365-06-ttcl", "Panel admin · 💎 Diagnóstico TTCL en bloques", "paneladmin_sis_ttcl");

    latencias.registrar("mensaje", "duende", 180);
    latencias.registrar("componente", "paneladmin_sis", 42);
    latencias.registrar("tarea", "Backup de la BD", 120);
    latencias.registrar("mensaje", "xp", 12);
    await boton("1365-07-latencias", "Panel admin · ⏱️ Latencias por manejador", "paneladmin_sis_latencias");

    guildSettings.setManySettings(gAlertas, {
        "alertas.enabled": true,
        "alertas.admin_ids": "111111111111111111,222222222222222222",
        "alertas.canal": "333333333333333333",
        "alertas.tipos": "error,gemini,odds,backup",
    });
    alertas._reiniciar();
    alertas.usarTransporte({
        destinatarios: () => ["111111111111111111", "222222222222222222"],
        enviar: async () => ({ enviadas: 2, enCanal: 0 }),
    });
    await alertas.probar("admin");
    alertas.usarTransporte(null);
    await boton("1365-08-alertas", "Panel admin · 🔔 Alertas por filas, categorías y vista previa", "paneladmin_sis_alertas", gAlertas);
    guildSettings.setSetting(gAlertas, "alertas.tipos", "error,gemini,backup");
    await boton(
        "1365-09-alertas-categoria-silenciada",
        "Panel admin · Alertas con una categoría silenciada",
        "paneladmin_sis_alertas",
        gAlertas,
    );
    alertas._reiniciar();

    const chatOriginal = process.env.OPENCODE_CHAT;
    delete process.env.OPENCODE_CHAT;
    const comprobarOriginal = gemini.comprobarModelo;
    gemini.comprobarModelo = async () => ({ ok: true, modelo: "gemini-2.5-flash", existe: true, usaHerramientas: true, ms: 342 });
    try {
        await boton("1365-11-probar-gemini-ok", "Panel admin · 🤖 Probar IA: Gemini responde", "paneladmin_sis_gemini");
    } finally {
        gemini.comprobarModelo = comprobarOriginal;
        if (chatOriginal !== undefined) process.env.OPENCODE_CHAT = chatOriginal;
    }
    gemini.comprobarModelo = async () => ({
        ok: false,
        existe: false,
        modelo: "gemini-retirado",
        motivo: "El modelo gemini-retirado no existe o ya no está disponible.",
    });
    try {
        await boton("1365-12-probar-gemini-no-existe", "Panel admin · 🤖 Probar IA: el modelo no existe", "paneladmin_sis_gemini");
    } finally {
        gemini.comprobarModelo = comprobarOriginal;
    }

    const opencodeAntes = {
        chatActivo: opencode.chatActivo,
        config: opencode.config,
        generarTexto: opencode.generarTexto,
    };
    const apiOriginal = process.env.OPENCODE_API_KEY;
    process.env.OPENCODE_CHAT = "1";
    process.env.OPENCODE_API_KEY = "clave-muestra";
    opencode.chatActivo = () => true;
    opencode.config = () => ({ modeloChat: "modelo-de-muestra" });
    opencode.generarTexto = async () => {
        throw new Error("connect ECONNREFUSED 127.0.0.1:4096");
    };
    try {
        await boton("1365-13-probar-opencode-caido", "Panel admin · 🤖 Probar IA: OpenCode caído", "paneladmin_sis_gemini");
    } finally {
        opencode.chatActivo = opencodeAntes.chatActivo;
        opencode.config = opencodeAntes.config;
        opencode.generarTexto = opencodeAntes.generarTexto;
        if (chatOriginal === undefined) delete process.env.OPENCODE_CHAT;
        else process.env.OPENCODE_CHAT = chatOriginal;
        if (apiOriginal === undefined) delete process.env.OPENCODE_API_KEY;
        else process.env.OPENCODE_API_KEY = apiOriginal;
    }
}

async function guardarPanel1366() {
    const backups = require("../src/systems/backups");
    const programados = require("../src/systems/mensajesProgramados");
    const tareas = require("../src/core/tareasRegistro");
    const g = "g-muestra-1366";
    const gVacio = "g-muestra-1366-vacio";
    const gMsgs = "g-muestra-1366-msgs";
    const gMsgsLargo = "g-muestra-1366-msgs-largo";
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g) => {
        const payload = await pulsar(guildId, customId);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };

    // 💾 Copias: sin ninguna, con la de hoy ya existente, confirmación de sustituir, hecha y errores.
    fs.rmSync(backups.BACKUP_DIR, { recursive: true, force: true });
    await boton("1366-01-copias-sin-copias", "Panel admin · 💾 Copias sin ninguna copia todavía", "paneladmin_sis_copias");
    fs.mkdirSync(backups.BACKUP_DIR, { recursive: true });
    fs.writeFileSync(path.join(backups.BACKUP_DIR, "banco-2026-12-31.db"), Buffer.alloc(2048, 1));
    fs.writeFileSync(path.join(backups.BACKUP_DIR, `banco-${backups.fechaLocal()}.db`), Buffer.alloc(4096, 1));
    await boton("1366-02-copias-con-hoy", "Panel admin · 💾 Copias con la de hoy ya existente", "paneladmin_sis_copias");
    await boton("1366-03-copias-confirmar", "Panel admin · 💾 Confirmación de sustituir la copia de hoy", "paneladmin_sis_copia_hacer");
    const hacerBackupOriginal = backups.hacerBackup;
    backups.hacerBackup = async () => ({
        fichero: `banco-${backups.fechaLocal()}.db`,
        bytes: 4096,
        ms: 142,
        borradas: 0,
        integra: true,
    });
    try {
        await boton("1366-04-copias-hecha", "Panel admin · 💾 Copia hecha (resultado)", "paneladmin_sis_copia_confirmar");
    } finally {
        backups.hacerBackup = hacerBackupOriginal;
    }
    backups.hacerBackup = async () => ({
        fichero: `banco-${backups.fechaLocal()}.db`,
        bytes: 0,
        ms: 8,
        borradas: 0,
        integra: false,
        motivo: "database disk image is malformed",
    });
    try {
        await boton("1366-05-copias-no-integra", "Panel admin · 💾 Copia descartada por integridad", "paneladmin_sis_copia_confirmar");
    } finally {
        backups.hacerBackup = hacerBackupOriginal;
    }
    backups.hacerBackup = async () => {
        throw new Error("database or disk is full");
    };
    try {
        await boton("1366-06-copias-error", "Panel admin · 💾 No se pudo hacer la copia", "paneladmin_sis_copia_confirmar");
    } finally {
        backups.hacerBackup = hacerBackupOriginal;
    }

    // 🕒 Tareas: estados, confirmación, en curso, fallida, lanzada y 25 paginadas.
    const ahora = Date.now();
    const listaTareas = [
        { indice: 0, nombre: "Resumen semanal", expr: "0 9 * * 1", siguiente: ahora + 3600_000, enCurso: false, ultima: null },
        {
            indice: 1,
            nombre: "Backup de la BD",
            expr: "30 4 * * *",
            siguiente: ahora + 7200_000,
            enCurso: false,
            ultima: { inicio: ahora - 3600_000, ms: 824, ok: true, error: null },
        },
        {
            indice: 2,
            nombre: "Limpieza de logs",
            expr: "0 * * * *",
            siguiente: ahora + 1800_000,
            enCurso: false,
            ultima: { inicio: ahora - 600_000, ms: 15, ok: false, error: "Error al leer el directorio de logs" },
        },
        { indice: 3, nombre: "Tarea lenta", expr: "*/5 * * * *", siguiente: ahora + 300_000, enCurso: true, ultima: null },
    ];
    const listarOriginal = tareas.listar;
    const lanzarOriginal = tareas.lanzar;
    try {
        tareas.listar = () => listaTareas;
        await boton("1366-07-tareas-lista", "Panel admin · 🕒 Tareas programadas por filas con su estado", "paneladmin_sis_tareas");
        await boton("1366-08-tareas-confirmar", "Panel admin · 🕒 Confirmación de lanzar una tarea", "paneladmin_sis_tarea_sel_0");
        tareas.lanzar = async () => ({ estado: "en_curso", nombre: "Tarea lenta" });
        await boton("1366-09-tareas-en-curso", "Panel admin · 🕒 Tarea que ya está en marcha", "paneladmin_sis_tarea_ok_3");
        tareas.lanzar = async () => ({ estado: "hecha", nombre: "Limpieza de logs" });
        tareas.listar = () => [
            listaTareas[0],
            {
                ...listaTareas[2],
                ultima: { inicio: Date.now(), ms: 16, ok: false, error: "Error al leer el directorio de logs" },
            },
            listaTareas[3],
        ];
        await boton("1366-10-tareas-fallida", "Panel admin · 🕒 Tarea lanzada que falla", "paneladmin_sis_tarea_ok_2");
        tareas.listar = () => [
            { ...listaTareas[0], ultima: { inicio: Date.now(), ms: 25, ok: true, error: null } },
            ...listaTareas.slice(1),
        ];
        tareas.lanzar = async () => ({ estado: "hecha", nombre: "Resumen semanal" });
        await boton("1366-11-tareas-lanzada", "Panel admin · 🕒 Tarea lanzada correctamente", "paneladmin_sis_tarea_ok_0");
        tareas.listar = () =>
            Array.from({ length: 25 }, (_, i) => ({
                indice: i,
                nombre: (`Tarea ${String(i + 1).padStart(2, "0")} de mantenimiento programado ` + "x".repeat(60)).slice(0, 100),
                expr: "0 * * * *",
                siguiente: ahora + (i + 1) * 60_000,
                enCurso: i === 7,
                ultima:
                    i % 5 === 0
                        ? { inicio: ahora - (i + 1) * 60_000, ms: 40 + i, ok: i % 2 === 0, error: i % 2 ? "fallo de prueba" : null }
                        : null,
            }));
        const paginasTareas = await seguirPantalla("paneladmin_sis_tareas");
        await guardarExtremos("1366-12-tareas-25", "Panel admin · 🕒 25 tareas programadas paginadas", paginasTareas);
    } finally {
        tareas.listar = listarOriginal;
        tareas.lanzar = lanzarOriginal;
    }

    // ✉️ Mensajes programados: sin ninguno, con pendientes, cancelado, ya no pendiente y 20 paginados.
    db.prepare("DELETE FROM mensajes_programados WHERE guildId IN (?, ?, ?)").run(gVacio, gMsgs, gMsgsLargo);
    await boton(
        "1366-13-mensajes-sin-mensajes",
        "Panel admin · ✉️ Mensajes programados sin ninguno pendiente",
        "paneladmin_sis_msgs",
        gVacio,
    );
    const m1 = programados.programar({
        guildId: gMsgs,
        autorId: ADMIN,
        destinoId: "600000000000000001",
        destinoNombre: "Ana",
        texto: "Nos vemos mañana a las 18:00 en el bosque.",
        enviarEn: ahora + 3600_000,
        ahora,
    });
    programados.programar({
        guildId: gMsgs,
        autorId: ADMIN,
        destinoId: "600000000000000002",
        destinoNombre: "Bruno",
        texto: "Recordatorio de la partida.",
        enviarEn: ahora + 2 * 3600_000,
        ahora,
    });
    programados.programar({
        guildId: gMsgs,
        autorId: ADMIN,
        destinoId: "600000000000000003",
        texto: "Mensaje sin nombre guardado.",
        enviarEn: ahora + 3 * 3600_000,
        ahora,
    });
    await boton("1366-14-mensajes-lista", "Panel admin · ✉️ Mensajes programados por filas con su cancelar", "paneladmin_sis_msgs", gMsgs);
    await boton(
        "1366-15-mensajes-confirmar",
        "Panel admin · ✉️ Confirmación de cancelar un mensaje",
        `paneladmin_sis_msgs_cancelar_${m1.id}`,
        gMsgs,
    );
    await boton(
        "1366-16-mensajes-cancelado",
        "Panel admin · ✉️ Mensaje cancelado y aviso en la lista",
        `paneladmin_sis_msgs_cancelar_ok_${m1.id}`,
        gMsgs,
    );
    await boton(
        "1366-17-mensajes-ya-no-pendiente",
        "Panel admin · ✉️ Confirmar otra vez un mensaje ya cancelado",
        `paneladmin_sis_msgs_cancelar_ok_${m1.id}`,
        gMsgs,
    );
    for (let i = 0; i < 20; i++) {
        programados.programar({
            guildId: gMsgsLargo,
            autorId: ADMIN,
            destinoId: `6000000000000010${String(i).padStart(2, "0")}`,
            destinoNombre: (`Destinatario ${i + 1} ` + "d".repeat(70)).slice(0, 100),
            texto: "Mensaje de prueba con texto privado.",
            enviarEn: ahora + (i + 1) * 3600_000,
            ahora,
        });
    }
    const paginasMensajes = await seguirPantalla("paneladmin_sis_msgs", { guildId: gMsgsLargo });
    await guardarExtremos("1366-18-mensajes-20", "Panel admin · ✉️ 20 mensajes programados paginados", paginasMensajes);
}

async function guardarPanel1367() {
    const sonidos = require("../src/systems/sonidos");
    const propuestas = require("../src/systems/sonidos/propuestas");
    const ajustes = require("../src/systems/sonidos/ajustes");
    const g = "g-muestra-1367";
    const gVacio = "g-muestra-1367-vacio";
    const gMuchos = "g-muestra-1367-muchos";
    const gProp = "g-muestra-1367-prop";
    const gPropMuchas = "g-muestra-1367-prop-muchas";
    const archivo = (nombreArchivo = "propuesta.mp3") => ({
        nombreArchivo,
        url: "https://x",
        tamano: 12,
        fetchFn: async () => ({ ok: true, headers: { get: () => null }, arrayBuffer: async () => Buffer.from("audio") }),
    });
    const campos = ({ valores = {}, roles = [], archivoSubido = null } = {}) => ({
        getTextInputValue: (k) => valores[k] ?? "",
        getRadioGroup: (k) => valores[k] ?? "0",
        getSelectedRoles: () => new Map(roles.map((r) => [r, {}])),
        getUploadedFiles: () => (archivoSubido ? { first: () => archivoSubido } : null),
    });
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivoFinal, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivoFinal, nombre, payload);
        return payload;
    };
    const modal = async (archivoFinal, nombre, guildId, customId, opciones = {}) => {
        const extra = { customId, fields: campos(opciones) };
        if (opciones.archivoSubido) {
            extra.fields = { ...campos(opciones), getUploadedFiles: () => ({ first: () => opciones.archivoSubido }) };
        }
        const it = interaccion1360(guildId, extra);
        await paneladmin.handleModal(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivoFinal, nombre, payload);
        return payload;
    };
    const seguir = async (primerId, guildId = g) => {
        const paginas = [];
        let id = primerId;
        for (let i = 0; i < 60 && id; i++) {
            const payload = await pulsar(guildId, id);
            paginas.push(payload);
            id = siguientePagina(payload);
        }
        return paginas;
    };
    const insertar = (guildId, nombre, categoria = null) =>
        Number(
            db
                .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en, categoria) VALUES (?, ?, ?, ?, ?, ?)")
                .run(guildId, nombre, "x.mp3", ADMIN, Date.now(), categoria).lastInsertRowid,
        );

    const fetchOriginal = global.fetch;
    global.fetch = async () => ({ ok: true, status: 200, arrayBuffer: async () => Buffer.alloc(500, 1).buffer });
    try {
        const idRisa = insertar(g, "Risa", "memes");
        const idTambor = insertar(g, "Tambor");
        const idCampana = insertar(g, "Campana", "ambiente");
        for (let i = 1; i <= 30; i++) insertar(gMuchos, `Sonido ${String(i).padStart(2, "0")}`, i % 3 === 0 ? "memes" : null);
        ajustes.contar(idCampana);
        ajustes.contar(idCampana);
        ajustes.contar(idRisa);

        await boton("1367-01-home-sin-sonidos", "Panel admin · 🔊 Sonidos sin ningún sonido", "paneladmin_sonidos_home", gVacio);
        await boton("1367-02-home-con-sonidos", "Panel admin · 🔊 Sonidos con una fila por cosa y su botón", "paneladmin_sonidos_home", g);
        await boton("1367-03-ajustes", "Panel admin · 🔊 Ajustes de sonidos por filas", "paneladmin_sonidos_ajustes", g);
        await boton("1367-04-elegir-editar", "Panel admin · ✏️ Elegir un sonido para editar por filas", "paneladmin_sonidos_editar", g);
        await guardarExtremos(
            "1367-05-elegir-30",
            "Panel admin · ✏️ Elegir sonido con 30 sonidos paginados",
            await seguir("paneladmin_sonidos_editar", gMuchos),
        );
        await boton(
            "1367-06-editar-opciones",
            "Panel admin · ✏️ Opciones de un sonido por filas",
            `paneladmin_sonidos_editar_${idRisa}`,
            g,
        );
        await modal(
            "1367-07-editar-renombrado",
            "Panel admin · ✏️ Sonido renombrado (resultado)",
            g,
            `paneladmin_sonidos_modal_renombrar_${idRisa}`,
            {
                valores: { nombre: "Risa de Ana" },
            },
        );
        await modal(
            "1367-08-volumen-invalido",
            "Panel admin · ✏️ Volumen fuera de rango (error con detalle)",
            g,
            `paneladmin_sonidos_modal_volumen_${idRisa}`,
            {
                valores: { volumen: "500" },
            },
        );
        await boton(
            "1367-09-sonido-ya-no-existe",
            "Panel admin · ✏️ Sonido borrado mientras se edita",
            "paneladmin_sonidos_editar_999999",
            g,
        );
        await boton("1367-10-borrado", "Panel admin · 🗑️ Sonido borrado con aviso en Sonidos", `paneladmin_sonidos_borrar_${idTambor}`, g);
        await boton("1367-11-eventos", "Panel admin · 🔔 Sonidos de eventos por filas", "paneladmin_sonidos_eventos", g);
        await boton("1367-12-elegir-evento", "Panel admin · 🔔 Elegir sonido para un evento", "paneladmin_sonidos_evento_logro", g);
        await boton(
            "1367-13-evento-asignado",
            "Panel admin · 🔔 Evento con sonido asignado y aviso",
            `paneladmin_sonidos_evento_logro_elegir_${idCampana}`,
            g,
        );
        await boton("1367-14-ranking", "Panel admin · 📊 Sonidos más usados", "paneladmin_sonidos_ranking", g);
        await modal("1367-15-horario-guardado", "Panel admin · 🌙 Horario de silencio guardado", g, "paneladmin_sonidos_modal_horario", {
            valores: { desde: "22:00", hasta: "08:00", apagado: "0" },
        });

        for (let i = 1; i <= 3; i++)
            await propuestas.proponer(gProp, { nombre: `Propuesta ${i}`, userId: `60000000000000000${i}`, archivo: archivo() });
        await boton("1367-16-propuestas", "Panel admin · 📥 Sonidos propuestos por filas", "paneladmin_sonidos_prop", gProp);
        const primera = propuestas.listar(gProp)[0];
        await boton(
            "1367-17-propuesta-detalle",
            "Panel admin · 📥 Detalle de una propuesta por filas",
            `paneladmin_sonidos_prop_ver_${primera.id}`,
            gProp,
        );
        await boton(
            "1367-18-propuesta-aprobada",
            "Panel admin · 📥 Propuesta aprobada con aviso",
            `paneladmin_sonidos_prop_ok_${primera.id}`,
            gProp,
        );
        await boton(
            "1367-19-propuesta-ya-resuelta",
            "Panel admin · 📥 Propuesta ya resuelta (error)",
            `paneladmin_sonidos_prop_ok_${primera.id}`,
            gProp,
        );
        const segunda = propuestas.listar(gProp)[0];
        fs.rmSync(propuestas.rutaDe(segunda), { force: true });
        await boton(
            "1367-20-propuesta-sin-fichero",
            "Panel admin · 📥 Propuesta con el fichero borrado (error)",
            `paneladmin_sonidos_prop_oir_${segunda.id}`,
            gProp,
        );

        const insertarPropuesta = db.prepare(
            "INSERT INTO sonido_propuestas (guildId, userId, nombre, archivo, creado_en) VALUES (?, ?, ?, ?, ?)",
        );
        for (let i = 0; i < 25; i++) {
            const nombre = (`Propuesta ${String(i + 1).padStart(2, "0")} ` + "s".repeat(40)).slice(0, 32);
            insertarPropuesta.run(gPropMuchas, `autor${i}`, nombre, `propuesta-${i}.mp3`, Date.now() + i);
        }
        await guardarExtremos(
            "1367-21-propuestas-25",
            "Panel admin · 📥 25 propuestas paginadas por filas",
            await seguir("paneladmin_sonidos_prop", gPropMuchas),
        );

        const reproducirOriginal = sonidos.reproducir;
        sonidos.reproducir = async () => ({ ok: false, motivo: "Entra en un canal de voz para probar sonidos." });
        try {
            const it = interaccion1360(g, { customId: `paneladmin_sonidos_probar_${idRisa}` });
            await paneladmin.handleButton(it.client, it);
            await new Promise((r) => setImmediate(r));
            await guardarPantalla("1367-22-probar-sin-voz", "Panel admin · ▶ Probar sin canal de voz (aviso V2)", ultimo(it.followUp));
        } finally {
            sonidos.reproducir = reproducirOriginal;
        }
    } finally {
        global.fetch = fetchOriginal;
    }
}

async function guardarPanel1368() {
    const g = "g-muestra-1368";
    const gOff = "g-muestra-1368-desactivado";
    const gCero = "g-muestra-1368-tope-cero";
    const gVacio = "g-muestra-1368-vacio";
    const insertarObjeto = (nombre) =>
        Number(
            db
                .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, unico, efecto) VALUES (?, ?, ?, ?, ?, ?, ?)")
                .run(nombre, "Objeto de muestra.", "consumible", "provisiones", "común", 0, null).lastInsertRowid,
        );
    const candado = insertarObjeto("Candado del bosque");
    const trampa = insertarObjeto("Trampa para ladrones");
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const modal = async (archivo, nombre, guildId, customId, valores) => {
        const it = interaccion1360(guildId, {
            customId,
            fields: { getTextInputValue: (k) => valores[k] ?? "" },
        });
        await paneladmin.handleModal(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const canal = async (archivo, nombre, guildId, values) => {
        const it = interaccion1360(guildId, { customId: "paneladmin_pase_canal_select", values });
        await paneladmin.handleChannelSelect(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };

    guildSettings.setManySettings(g, {
        "pase.canal_nivel": "222222222222222222",
        "pase.objetos": JSON.stringify({ 5: candado, 10: trampa }),
        "pase.tope_casino": 100,
    });
    await boton("1368-01-home", "Panel admin · 🛡️ Pase por filas con estado, topes, XP, canal y objetos", "paneladmin_pase_home", g);
    guildSettings.setSetting(gOff, "pase.activo", false);
    await boton("1368-02-pase-desactivado", "Panel admin · 🛡️ Pase desactivado con su botón Activar", "paneladmin_pase_home", gOff);
    guildSettings.setSetting(gCero, "pase.tope_mensaje", 0);
    await boton("1368-03-tope-0", "Panel admin · 📊 Tope 0 XP/día (por defecto 120)", "paneladmin_pase_home", gCero);
    await boton(
        "1368-04-cambiar-tope-prompt",
        "Panel admin · 📊 Cambiar un tope: prompt V2 con selector de categoría",
        "paneladmin_pase_topes",
        g,
    );
    await modal("1368-05-tope-guardado", "Panel admin · ✅ Tope guardado (resultado en V2)", g, "paneladmin_pase_modal_tope_mensaje", {
        tope: "40",
    });
    await modal(
        "1368-06-tope-invalido",
        "Panel admin · ❌ Tope no válido con título corto y detalle",
        g,
        "paneladmin_pase_modal_tope_casino",
        {
            tope: "100001",
        },
    );
    await modal("1368-07-curva-guardada", "Panel admin · ✅ Curva de XP guardada", g, "paneladmin_pase_modal_curva", {
        base: "300",
        paso: "50",
    });
    await modal("1368-08-curva-invalida", "Panel admin · ❌ Curva no válida con título corto y detalle", g, "paneladmin_pase_modal_curva", {
        base: "0",
        paso: "50",
    });
    await modal("1368-09-objetos-guardados", "Panel admin · ✅ Objetos por nivel guardados", g, "paneladmin_pase_modal_objetos", {
        objetos: "5: Candado del bosque, 10: Trampa para ladrones",
    });
    await modal(
        "1368-10-objetos-nivel-inexistente",
        "Panel admin · ❌ Objetos con nivel inexistente (21)",
        g,
        "paneladmin_pase_modal_objetos",
        { objetos: "21: Candado del bosque" },
    );
    const itSel = interaccion1360(g, { customId: "paneladmin_pase_tope_sel", values: ["inventada"] });
    await paneladmin.handleStringSelect(itSel.client, itSel);
    await guardarPantalla(
        "1368-11-categoria-desconocida",
        "Panel admin · ❌ Categoría desconocida del desplegable de topes",
        ultimo(itSel.editReply) || ultimo(itSel.update) || ultimo(itSel.reply),
    );
    await canal("1368-12-canal-elegido", "Panel admin · 📢 Canal de anuncios guardado", g, ["333333333333333333"]);
    await boton("1368-13-home-vacio", "Panel admin · 🛡️ Pase sin canal ni objetos guardados", "paneladmin_pase_home", gVacio);
}

async function guardarPanel1369() {
    const g = "g-muestra-1369";
    const resumenAdmin = require("../src/systems/resumenAdmin");
    const plexFichas = require("../src/systems/plexFichas");
    const pulsar = async (guildId, customId, extra = {}) => {
        const it = interaccion1360(guildId, { customId, ...extra });
        await paneladmin.handleButton(it.client, it);
        return ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
    };
    const boton = async (archivo, nombre, customId, guildId = g, extra = {}) => {
        const payload = await pulsar(guildId, customId, extra);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };
    const modal = async (archivo, nombre, guildId, customId, fields) => {
        const it = interaccion1360(guildId, { customId, fields });
        await paneladmin.handleModal(it.client, it);
        const payload = ultimo(it.editReply) || ultimo(it.update) || ultimo(it.reply);
        await guardarPantalla(archivo, nombre, payload);
        return payload;
    };

    // Cabeceras dibujadas de todas las secciones (ya sin «…») y la de Sonidos con su subtítulo largo.
    for (const seccion of Object.keys(dibujoAdmin.CABECERAS)) {
        const png = await dibujoAdmin.renderizarCabecera({ seccion, gremio: "Bosque Encantado" });
        const archivo = `1369-00-cabecera-${seccion}.png`;
        fs.writeFileSync(path.join(outDir, archivo), png);
        console.log(archivo);
    }
    const sonidos = await dibujoAdmin.renderizarCabecera({
        seccion: "sistema",
        titulo: "SONIDOS",
        detalle: "Subir, probar, editar y ajustar los sonidos del servidor",
        gremio: "Bosque Encantado",
    });
    fs.writeFileSync(path.join(outDir, "1369-00-cabecera-sonidos.png"), sonidos);
    console.log("1369-00-cabecera-sonidos.png");

    // Clasificación semanal: home, prompt de canal y canal guardado.
    guildSettings.setManySettings(g, { "clasificacion.canal": "123456789012345678", "clasificacion.premio": 500 });
    await boton("1369-01-semanal-home", "Panel admin · 🏆 Clasificación semanal en V2", "paneladmin_semanal_home", g);
    await boton(
        "1369-02-semanal-canal-prompt",
        "Panel admin · 📢 Prompt del canal de la clasificación semanal",
        "paneladmin_semanal_canal",
        g,
    );
    const itCanal = interaccion1360(g, { customId: "paneladmin_semanal_canal_select", values: ["234567890123456789"] });
    await paneladmin.handleChannelSelect(itCanal.client, itCanal);
    await guardarPantalla(
        "1369-03-semanal-canal-guardado",
        "Panel admin · ✅ Canal de la clasificación guardado",
        ultimo(itCanal.editReply) || ultimo(itCanal.update) || ultimo(itCanal.reply),
    );

    // Vista previa del resumen semanal con datos de muestra.
    const ahora = Date.now();
    const resumenOriginal = resumenAdmin.construir;
    resumenAdmin.construir = () => ({
        ahora,
        desde: ahora - 7 * 86400 * 1000,
        dias: 7,
        e: { total: 2, lista: [{ veces: 2, texto: "Error de prueba en el bosque" }], principioPerdido: false },
        c: { total: 3, lista: [{ comando: "perfil", veces: 3 }], principioPerdido: false },
        g: {
            llamadas: 4,
            errores: 1,
            cuotaAgotada: 0,
            tokensEntrada: 1000,
            tokensSalida: 500,
            desdeArranque: true,
            arranque: ahora - 3600 * 1000,
        },
        odds: { restantes: 40, at: ahora - 60 * 1000 },
        creditosAviso: 50,
    });
    try {
        await boton("1369-04-resumen-semanal", "Panel admin · 📊 Vista previa del resumen semanal en V2", "paneladmin_sis_resumen", g);
    } finally {
        resumenAdmin.construir = resumenOriginal;
    }

    // Borrador de sorteo en V2 y descarte con vuelta.
    const itSorteo = interaccion1360(g, {
        customId: "paneladmin_cfg_sorteos_new_modal",
        fields: {
            getTextInputValue: (k) => ({ premio: "1000", horas: "24" })[k] ?? "",
            getSelectedChannels: () => new Map([["123456789012345678", {}]]),
            getStringSelectValues: () => ["dinero"],
        },
    });
    await paneladmin.handleModal(itSorteo.client, itSorteo);
    await guardarPantalla(
        "1369-05-sorteo-borrador",
        "Panel admin · 🎁 Borrador de sorteo con publicar sin requisitos o añadir requisitos",
        ultimo(itSorteo.reply),
    );
    await boton("1369-06-sorteo-descartado", "Panel admin · ❌ Sorteo descartado con vuelta", "paneladmin_cfg_sorteos_draft_cancel", g);

    // Prompts del panel migrados a V2 (canal, rol, persona, anime y apuestas).
    await boton(
        "1369-07-prompt-canal-niveles",
        "Panel admin · 📢 Prompt del canal de anuncios de Niveles",
        "paneladmin_levels_cfg_channel",
        g,
    );
    await boton("1369-08-prompt-ignorar-canal", "Panel admin · 🚫 Prompt de canal a ignorar", "paneladmin_levels_ignored_add", g);
    await boton("1369-09-prompt-rol-sin-xp", "Panel admin · 🎭 Prompt de rol sin XP", "paneladmin_levels_ignored_role_add", g);
    await modal(
        "1369-10-prompt-rol-recompensa",
        "Panel admin · 🎭 Prompt de rol para una recompensa",
        g,
        "paneladmin_levels_reward_add_modal",
        { getTextInputValue: (k) => ({ nivel: "12" })[k] ?? "" },
    );
    await boton("1369-11-prompt-apodo", "Panel admin · 👤 Prompt para elegir a la persona del apodo", "paneladmin_apodos_add", g);
    await boton("1369-12-prompt-vincular-plex", "Panel admin · 🔗 Prompt para vincular con Plex", "paneladmin_plex_link", g);
    await boton("1369-13-prompt-canal-plex", "Panel admin · 📺 Prompt de canal permitido de Plex", "paneladmin_plex_channel_add", g);
    const bibliotecasOriginal = plexFichas.bibliotecas;
    plexFichas.bibliotecas = async () => [
        { tipo: "movie", nombre: "Películas", id: "1", items: 900 },
        { tipo: "show", nombre: "Anime", id: "3", items: 40 },
    ];
    try {
        await boton("1369-14-prompt-anime-plex", "Panel admin · 🎌 Prompt de bibliotecas de anime de Plex", "paneladmin_plex_anime", g);
    } finally {
        plexFichas.bibliotecas = bibliotecasOriginal;
    }
    await boton("1369-15-prompt-canal-apuestas", "Panel admin · 📢 Prompt del canal de resultados de Apuestas", "paneladmin_apu_canal", g);
}

async function main() {
    if (process.argv.includes("--solo-1369")) {
        await guardarPanel1369();
        return;
    }
    if (process.argv.includes("--solo-1368")) {
        await guardarPanel1368();
        return;
    }
    if (process.argv.includes("--solo-1367")) {
        await guardarPanel1367();
        return;
    }
    if (process.argv.includes("--solo-1366")) {
        await guardarPanel1366();
        return;
    }
    if (process.argv.includes("--solo-1365")) {
        await guardarPanel1365();
        return;
    }
    if (process.argv.includes("--solo-1364")) {
        await guardarPanel1364();
        return;
    }
    if (process.argv.includes("--solo-1363")) {
        await guardarPanel1363();
        return;
    }
    if (process.argv.includes("--solo-1362")) {
        await guardarPanel1362();
        return;
    }
    if (process.argv.includes("--solo-1361")) {
        await guardarPanel1361();
        return;
    }
    if (process.argv.includes("--solo-1360")) {
        await guardarPanel1360();
        return;
    }
    if (process.argv.includes("--solo-1359")) {
        await guardarPanel1359();
        return;
    }
    if (process.argv.includes("--solo-1358")) {
        await guardarPanel1358();
        return;
    }
    if (process.argv.includes("--solo-1357")) {
        await guardarPanel1357();
        return;
    }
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
    await guardarPantalla("02-catalogo", "Panel admin · Catálogo de objetos", ultimo(catalogo.editReply) || ultimo(catalogo.update));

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
    await guardarExtremos("09-plex-40", "Panel admin · Plex con 40 vínculos", await seguirPantalla("paneladmin_plex_vinculos"));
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
    await guardarPanel1348();
    await guardarPanel1349();
    await guardarPanel1350();
    await guardarPanel1351();
    await guardarPanel1352();
    await guardarPanel1353();
    await guardarPanel1354();
    await guardarPanel1355();
    await guardarPanel1356();
    await guardarPanel1357();
    await guardarPanel1358();
    await guardarPanel1359();
    await guardarPanel1360();
    await guardarPanel1361();
    await guardarPanel1362();
    await guardarPanel1363();
    await guardarPanel1364();
    await guardarPanel1365();
    await guardarPanel1366();
    await guardarPanel1367();
    await guardarPanel1368();
    await guardarPanel1369();
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
