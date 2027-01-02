// 🔊 Vistas V2 de /paneladmin → Sonidos (#1367): portada por filas, elegir sonido, opciones de editar, ajustes,
// eventos y ranking. Conserva ids, datos, reglas, permisos y auditoría; la lógica y los formularios viven en
// sonidos.js, sonidosAjustes.js y sonidosPropuestas.js.
const { ButtonStyle } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const eventos = require("../systems/sonidos/eventos");
const propuestas = require("../systems/sonidos/propuestas");
const guildSettings = require("../systems/guildSettings");
const { pantallaAdmin, boton, fila, filaBotones, filaPaginasTexto, paginarFilasAdmin, textoFilaAdmin } = require("./pantallaAdmin");
const {
    ID_HOME,
    ID_AJUSTES,
    VOLVER_HOME,
    VOLVER_EVENTOS,
    MAX_FILAS,
    PRESUPUESTO,
    limpio,
    lineaCaos,
    lineaSilencio,
} = require("./sonidosComunVista");

const TEXTO_FORMATOS = "Los reproduce **/sonidos** (con el botón de cada uno). Formatos: mp3, ogg o wav, hasta 1 MB.";
const TEXTO_EVENTOS = "Un evento hace sonar su sonido solo si el bot está en un canal de voz por /voz y no suena otro sonido.";

const datosSonido = (s) => ({ titulo: `🔊 ${limpio(s.nombre)}`, resumen: s.categoria ? `🏷️ ${limpio(s.categoria)}` : "" });
const textoFilaSonido = (s) => textoFilaAdmin(datosSonido(s));

const filaAccion = (titulo, resumen, customId, etiqueta, estilo = ButtonStyle.Secondary, disabled = false) =>
    fila({ titulo, resumen, boton: boton(customId, etiqueta, estilo, disabled) });

function elementosHome(total, nPropuestas, porRevisar) {
    const sinSonidos = "Todavía no hay ningún sonido.";
    return [
        filaAccion(
            "➕ Subir sonido",
            "Nombre (hasta 32 caracteres) y archivo mp3, ogg o wav de hasta 1 MB.",
            "paneladmin_sonidos_subir",
            "➕ Subir sonido",
            ButtonStyle.Success,
        ),
        filaAccion(
            "▶ Probar un sonido",
            total ? "Suena en tu canal de voz, sin salir del panel." : sinSonidos,
            "paneladmin_sonidos_probar",
            "▶ Probar",
            ButtonStyle.Primary,
            !total,
        ),
        filaAccion(
            "✏️ Editar un sonido",
            total ? "Nombre, archivo, volumen, categoría y roles." : sinSonidos,
            "paneladmin_sonidos_editar",
            "✏️ Editar",
            ButtonStyle.Secondary,
            !total,
        ),
        filaAccion(
            "🗑️ Borrar un sonido",
            total ? "Se quita del panel, del disco y de los eventos." : sinSonidos,
            "paneladmin_sonidos_borrar",
            "🗑️ Borrar",
            ButtonStyle.Danger,
            !total,
        ),
        filaAccion(
            "🔔 Sonidos de eventos",
            "Qué suena al desbloquear un logro o al ganar una apuesta grande.",
            "paneladmin_sonidos_eventos",
            "🔔 Eventos",
        ),
        filaAccion("📊 Sonidos más usados", "El ranking del servidor por reproducciones.", "paneladmin_sonidos_ranking", "📊 Más usados"),
        filaAccion(`📥 Sonidos propuestos (${nPropuestas})`, porRevisar, "paneladmin_sonidos_prop", "📥 Propuestas"),
        filaAccion("⚙️ Ajustes de sonidos", "Horario de silencio, sonidos de fuera, XP y modo caos.", ID_AJUSTES, "⚙️ Ajustes"),
    ];
}

/** Pantalla V2 de 🔊 Sonidos: una fila por cosa con su botón y sin la lista aquí (está en elegir sonido). */
function buildSonidosHome(guildId, pagina = 0, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const total = sonidos.listar(guildId).length;
    const cfg = guildSettings.getSettings(guildId).sonidos;
    const nPropuestas = propuestas.listar(guildId).length;
    const porRevisar = nPropuestas
        ? `${nPropuestas} ${nPropuestas === 1 ? "pendiente" : "pendientes"} de revisar.`
        : "No hay ninguno pendiente.";
    const bloques = [aviso, `Sonidos del servidor: **${total}**.\n${TEXTO_FORMATOS}`, lineaSilencio(cfg), lineaCaos(cfg)].filter(Boolean);
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: "## 🔊 Sonidos",
        tituloDibujo: "SONIDOS",
        detalle: "Subir, probar, editar y ajustar los sonidos del servidor",
        gremio,
        sinDibujo,
        bloques,
        elementos: elementosHome(total, nPropuestas, porRevisar),
        filas: [
            filaBotones(
                boton(ID_HOME, "🔄 Refrescar", ButtonStyle.Primary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 de ⚙️ Ajustes de sonidos: horario, de fuera, XP y modo caos, cada uno en su fila. */
function buildAjustes(guildId, { gremio = "", sinDibujo = false } = {}) {
    const cfg = guildSettings.getSettings(guildId).sonidos;
    const caosActivo = Boolean(cfg.caos);
    const elementos = [
        fila({
            titulo: "🌙 Horario de silencio",
            resumen: lineaSilencio(cfg),
            boton: boton("paneladmin_sonidos_horario", "🌙 Horario", ButtonStyle.Secondary),
        }),
        fila({
            titulo: "🌐 Sonidos de fuera",
            resumen: "Quién puede soltar MyInstants y YouTube sin guardarlos.",
            boton: boton("paneladmin_sonidos_fuera", "🌐 De fuera", ButtonStyle.Secondary),
        }),
        fila({
            titulo: "✨ XP por sonidos",
            resumen: "Cuánta XP da cada sonido y quién subió el archivo.",
            boton: boton("paneladmin_sonidos_xp", "✨ XP", ButtonStyle.Secondary),
        }),
        fila({
            titulo: "🎲 Modo caos",
            resumen: lineaCaos(cfg),
            boton: boton(
                "paneladmin_sonidos_caos",
                caosActivo ? "🎲 Caos: activado" : "🎲 Caos: desactivado",
                caosActivo ? ButtonStyle.Success : ButtonStyle.Secondary,
            ),
        }),
    ];
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: "## ⚙️ Ajustes de sonidos",
        tituloDibujo: "AJUSTES DE SONIDOS",
        detalle: "Horario, de fuera, XP y modo caos",
        gremio,
        sinDibujo,
        elementos,
        filas: [filaBotones(boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary))],
    });
}

const MODOS = {
    borrar: {
        titulo: "## 🗑️ Borrar un sonido",
        tituloDibujo: "BORRAR UN SONIDO",
        detalle: "Elige cuál borrar; se quita del panel y del disco",
        texto: "Elige cuál borrar. Se quita del panel y del disco.",
        etiqueta: "🗑️ Borrar",
        estilo: ButtonStyle.Danger,
    },
    probar: {
        titulo: "## ▶ Probar un sonido",
        tituloDibujo: "PROBAR UN SONIDO",
        detalle: "Suena en tu canal de voz, sin salir de aquí",
        texto: "Elige uno y suena en tu canal de voz, sin salir de aquí. Si no estás en un canal, te lo digo.",
        etiqueta: "▶ Probar",
        estilo: ButtonStyle.Primary,
    },
    editar: {
        titulo: "## ✏️ Editar un sonido",
        tituloDibujo: "EDITAR UN SONIDO",
        detalle: "Nombre, archivo, volumen, categoría y roles",
        texto: "Elige cuál editar: puedes cambiarle el nombre, el archivo, el volumen, la categoría y los roles.",
        etiqueta: "✏️ Editar",
        estilo: ButtonStyle.Primary,
    },
};

const idDeFila = (modo, s, opciones) =>
    modo.startsWith("evento_") ? `paneladmin_sonidos_evento_${opciones.evento}_elegir_${s.id}` : `paneladmin_sonidos_${modo}_${s.id}`;

function filaSonido(s, modo, opciones) {
    return fila({ ...datosSonido(s), boton: boton(idDeFila(modo, s, opciones), opciones.etiqueta, opciones.estilo) });
}

/** Pantalla V2 de elegir un sonido: una fila por sonido con su botón y paginación. */
function buildElegirLista(guildId, modo, pagina, def, { gremio = "", sinDibujo = false, evento = null } = {}) {
    const lista = sonidos.listar(guildId);
    const opciones = {
        tamano: MAX_FILAS,
        presupuesto: PRESUPUESTO,
        textoDe: (s) => textoFilaSonido(s).length + def.etiqueta.length + 1,
    };
    const pag = paginarFilasAdmin(lista, pagina, opciones);
    const filas = [];
    const paginas = filaPaginasTexto(`paneladmin_sonidos_${modo}_p_`, pag);
    if (paginas) filas.push(paginas);
    const volver = evento
        ? boton("paneladmin_sonidos_eventos", VOLVER_EVENTOS, ButtonStyle.Secondary)
        : boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary);
    filas.push(filaBotones(volver));
    const defModo = { etiqueta: def.etiqueta, estilo: def.estilo, evento };
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: def.titulo,
        tituloDibujo: def.tituloDibujo,
        detalle: def.detalle,
        gremio,
        sinDibujo,
        bloques: [lista.length ? def.texto : "Todavía no hay ningún sonido. Sube uno desde Sonidos."],
        elementos: pag.items.map((s) => filaSonido(s, modo, defModo)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

const buildPantallaElegir = (guildId, modo, pagina = 0, opciones = {}) => buildElegirLista(guildId, modo, pagina, MODOS[modo], opciones);

/** La pantalla para elegir el sonido de un evento del bot (#326). */
const buildElegirEvento = (guildId, evento, pagina = 0, opciones = {}) => {
    const etiqueta = eventos.EVENTOS[evento];
    return buildElegirLista(
        guildId,
        `evento_${evento}`,
        pagina,
        {
            titulo: "## 🔔 Sonido de un evento",
            tituloDibujo: "SONIDO DE UN EVENTO",
            detalle: etiqueta,
            texto: `Elige el sonido que suena con «${etiqueta}».`,
            etiqueta: "🎵 Elegir",
            estilo: ButtonStyle.Primary,
        },
        { ...opciones, evento },
    );
};

/** Pantalla V2 de las opciones de un sonido: renombrar, archivo, volumen, categoría y roles, cada cosa en su fila. */
function buildOpcionesEditar(sonido, { gremio = "", sinDibujo = false } = {}) {
    const roles = ajustes.rolesDe(sonido.id);
    const filaOpcion = (titulo, resumen, accion, etiqueta, estilo = ButtonStyle.Secondary) =>
        fila({ titulo, resumen, boton: boton(`paneladmin_sonidos_${accion}_${sonido.id}`, etiqueta, estilo) });
    const elementos = [
        filaOpcion("✏️ Renombrar", `Nombre actual: **${limpio(sonido.nombre)}**`, "renombrar", "✏️ Renombrar", ButtonStyle.Primary),
        filaOpcion("🔁 Cambiar archivo", "El archivo nuevo sustituye al anterior.", "archivo", "🔁 Cambiar archivo", ButtonStyle.Primary),
        filaOpcion("🔉 Volumen", `Volumen: **${sonido.volumen} %**`, "volumen", "🔉 Volumen"),
        filaOpcion("🏷️ Categoría", `Categoría: **${limpio(sonido.categoria || ajustes.SIN_CATEGORIA)}**`, "categoria", "🏷️ Categoría"),
        filaOpcion("👥 Roles", `Roles: ${roles.length ? roles.map((r) => `<@&${r}>`).join(", ") : "**todos**"}`, "roles", "👥 Roles"),
    ];
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: `## ✏️ ${limpio(sonido.nombre)}`,
        tituloDibujo: "EDITAR SONIDO",
        detalle: "Nombre, archivo, volumen, categoría y roles",
        gremio,
        sinDibujo,
        bloques: [
            `Reproducciones: **${sonido.reproducciones}**. El archivo nuevo sustituye al anterior y el sonido conserva su sitio en la lista.`,
        ],
        elementos,
        filas: [
            filaBotones(
                boton("paneladmin_sonidos_editar", "◀ Otro sonido", ButtonStyle.Secondary),
                boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 de 🔔 Sonidos de eventos: cada evento en una fila para elegir su sonido y otra para quitarlo. */
function buildEventos(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const tienen = new Map(eventos.asociados(guildId).map((e) => [e.evento, e.nombre]));
    const minutos = guildSettings.getSettings(guildId).sonidos.eventos_minutos;
    const elementos = [];
    for (const [evento, etiqueta] of Object.entries(eventos.EVENTOS)) {
        const nombre = tienen.get(evento);
        const corto = etiqueta.split(" (")[0];
        elementos.push(
            fila({
                titulo: etiqueta,
                resumen: nombre ? `Suena: 🔊 **${limpio(nombre)}**` : "Sin sonido asignado",
                boton: boton(`paneladmin_sonidos_evento_${evento}`, nombre ? "🎵 Cambiar" : "🎵 Elegir", ButtonStyle.Primary),
            }),
        );
        elementos.push(
            fila({
                titulo: `🗑️ Quitar: ${corto}`,
                resumen: nombre ? `Quita **${limpio(nombre)}** de este evento.` : "No tiene sonido que quitar.",
                boton: boton(`paneladmin_sonidos_evento_quitar_${evento}`, "🗑️ Quitar", ButtonStyle.Danger, !nombre),
            }),
        );
    }
    elementos.push(
        fila({
            titulo: "⏱️ Intervalo entre sonidos del mismo evento",
            resumen: `Como mucho una vez cada **${minutos}** min por evento.`,
            boton: boton("paneladmin_sonidos_intervalo", "⏱️ Intervalo", ButtonStyle.Secondary),
        }),
    );
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: "## 🔔 Sonidos de eventos",
        tituloDibujo: "SONIDOS DE EVENTOS",
        detalle: "Un sonido para cada evento del bot",
        gremio,
        sinDibujo,
        bloques: [aviso, TEXTO_EVENTOS].filter(Boolean),
        elementos,
        filas: [filaBotones(boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary))],
    });
}

/** Pantalla V2 de 📊 Sonidos más usados: el ranking en texto y la vuelta a Sonidos. */
function buildRanking(guildId, presentes = null, { gremio = "", sinDibujo = false } = {}) {
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: "## 📊 Sonidos más usados",
        tituloDibujo: "SONIDOS MÁS USADOS",
        detalle: "El ranking del servidor por reproducciones",
        gremio,
        sinDibujo,
        bloques: [ajustes.textoRanking(guildId, 15, presentes)],
        filas: [filaBotones(boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary))],
    });
}

module.exports = {
    datosSonido,
    textoFilaSonido,
    buildSonidosHome,
    buildAjustes,
    buildPantallaElegir,
    buildElegirEvento,
    buildOpcionesEditar,
    buildEventos,
    buildRanking,
};
