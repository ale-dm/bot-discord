// 🔊 Ajustes de los sonidos en /paneladmin (#1367): volumen (#328), categoría (#325) y roles (#329) de cada sonido,
// horario de silencio (#330), sonido de cada evento (#326), más usados (#297), XP y modo caos, en V2 por filas. Las
// vistas están en sonidosVistas.js; lo básico (subir, probar, editar, borrar) está en sonidos.js.
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const silencio = require("../systems/sonidos/silencio");
const directo = require("../systems/sonidos/directo");
const eventos = require("../systems/sonidos/eventos");
const caos = require("../systems/sonidos/caos");
const adminAudit = require("../systems/adminAudit");
const guildSettings = require("../systems/guildSettings");
const { createLogger } = require("../core/logger");
const { asegurar } = require("../systems/miembrosPresentes");
const { modalConCampos, rolesElegidos, SI_NO_NUMERICO } = require("./common");
const { COLOR_ERROR, responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const {
    ID_HOME,
    ID_AJUSTES,
    VOLVER_HOME,
    VOLVER_AJUSTES,
    VOLVER_EVENTOS,
    limpio,
    lineaCaos,
    lineaSilencio,
    buildResultadoSonidos,
    buildSonidoNoExiste,
} = require("./sonidosComunVista");
const { buildSonidosHome, buildAjustes, buildElegirEvento, buildEventos, buildRanking } = require("./sonidosVistas");

const log = createLogger("PanelAdmin").child("Sonidos");
const CAMBIOS_DE_SONIDO = /^paneladmin_sonidos_(volumen|categoria|roles)_(\d+)$/;
const MODAL_DE_SONIDO = /^paneladmin_sonidos_modal_(volumen|categoria|roles)_(\d+)$/;
const gremioDe = (interaction) => interaction.guild?.name || "";

const modalVolumen = (sonido) =>
    modalConCampos(`paneladmin_sonidos_modal_volumen_${sonido.id}`, "🔉 Volumen del sonido", [
        {
            id: "volumen",
            label: `Volumen (${ajustes.VOLUMEN_MIN} a ${ajustes.VOLUMEN_MAX} %)`,
            placeholder: "100 es el original",
            value: String(sonido.volumen),
            maxLength: 3,
        },
    ]);

const modalCategoria = (sonido) =>
    modalConCampos(`paneladmin_sonidos_modal_categoria_${sonido.id}`, "🏷️ Categoría del sonido", [
        {
            id: "categoria",
            label: "Categoría (vacía = sin categoría)",
            placeholder: "memes, ambiente, reacciones…",
            value: sonido.categoria || "",
            required: false,
            maxLength: ajustes.CATEGORIA_MAX,
        },
    ]);

const modalRoles = (sonido) =>
    modalConCampos(`paneladmin_sonidos_modal_roles_${sonido.id}`, "👥 Quién puede usarlo", [
        {
            tipo: "rol",
            id: "roles",
            label: "Roles (ninguno = todo el mundo)",
            multiple: true,
            required: false,
            valores: ajustes.rolesDe(sonido.id),
        },
    ]);

function modalHorario(guildId) {
    const cfg = guildSettings.getSettings(guildId).sonidos;
    return modalConCampos("paneladmin_sonidos_modal_horario", "🌙 Horario de silencio", [
        {
            id: "desde",
            label: "Silencio desde (HH:MM, hora de Madrid)",
            placeholder: "00:00",
            value: cfg.silencio_desde,
            required: false,
            maxLength: 5,
        },
        { id: "hasta", label: "Hasta (HH:MM)", placeholder: "08:00", value: cfg.silencio_hasta, required: false, maxLength: 5 },
        { tipo: "radio", id: "apagado", label: "Sonidos apagados del todo", opciones: SI_NO_NUMERICO, valor: cfg.apagado ? "1" : "0" },
    ]);
}

/** Quién puede soltar sonidos de fuera (MyInstants y YouTube) sin guardarlos. */
const modalFuera = (guildId) =>
    modalConCampos("paneladmin_sonidos_modal_fuera", "🌐 Sonidos de fuera", [
        {
            tipo: "radio",
            id: "apagado",
            label: "Soltar MyInstants y YouTube",
            opciones: [
                { label: "Permitido", value: "0" },
                { label: "Desactivado", value: "1" },
            ],
            valor: guildSettings.getSettings(guildId).sonidos.directo_apagado ? "1" : "0",
        },
        {
            tipo: "rol",
            id: "roles",
            label: "Solo estos roles (ninguno = todos)",
            multiple: true,
            required: false,
            valores: directo.rolesPermitidos(guildId),
        },
    ]);

const CAMPOS_XP = [
    { id: "xp", clave: "xp", label: "XP por sonido (0 = no da)", max: 500 },
    { id: "espera", clave: "xp_espera_seg", label: "Segundos entre dos que dan XP", max: 3600 },
    { id: "autor", clave: "xp_autor", label: "XP para quien subió el sonido", max: 500 },
];

const modalXp = (guildId) =>
    modalConCampos(
        "paneladmin_sonidos_modal_xp",
        "✨ XP por sonidos",
        CAMPOS_XP.map((c) => ({
            id: c.id,
            label: c.label,
            value: String(guildSettings.getSettings(guildId).sonidos[c.clave]),
            maxLength: 4,
        })),
    );

const modalIntervalo = (guildId) =>
    modalConCampos("paneladmin_sonidos_modal_intervalo", "⏱️ Intervalo de los eventos", [
        {
            id: "minutos",
            label: "Minutos entre dos sonidos del mismo evento",
            value: String(guildSettings.getSettings(guildId).sonidos.eventos_minutos),
            maxLength: 4,
        },
    ]);

const resultado = (interaction, datos) =>
    responderFormulario(interaction, () => buildResultadoSonidos({ ...datos, gremio: gremioDe(interaction) }));

/** Aplica el horario de silencio y el interruptor de apagado. */
async function guardarHorario(interaction) {
    const volver = { volverId: ID_AJUSTES, volverEtiqueta: VOLVER_AJUSTES };
    const horario = silencio.validarHorario(interaction.fields.getTextInputValue("desde"), interaction.fields.getTextInputValue("hasta"));
    if (!horario.ok) {
        return resultado(interaction, { titulo: "❌ Horario no válido", detalle: horario.motivo, color: COLOR_ERROR, ...volver });
    }
    guildSettings.setManySettings(interaction.guildId, {
        "sonidos.silencio_desde": horario.desde,
        "sonidos.silencio_hasta": horario.hasta,
        "sonidos.apagado": interaction.fields.getRadioGroup("apagado") === "1",
    });
    log.info(`${interaction.user.tag} cambió el horario de silencio de los sonidos en ${interaction.guildId}`);
    return resultado(interaction, {
        titulo: "✅ Horario de silencio guardado",
        detalle: lineaSilencio(guildSettings.getSettings(interaction.guildId).sonidos),
        ...volver,
    });
}

function guardarFuera(interaction) {
    const apagado = interaction.fields.getRadioGroup("apagado") === "1";
    const roles = rolesElegidos(interaction.fields, "roles");
    guildSettings.setManySettings(interaction.guildId, { "sonidos.directo_apagado": apagado, "sonidos.directo_roles": roles.join(",") });
    log.info(`${interaction.user.tag} cambió los sonidos de fuera en ${interaction.guildId}`);
    const quien = roles.length ? roles.map((r) => `<@&${r}>`).join(", ") : "cualquiera";
    return resultado(interaction, {
        titulo: "✅ Sonidos de fuera guardados",
        detalle: apagado ? "Los sonidos de fuera quedan **desactivados**." : `Los puede soltar ${quien}.`,
        volverId: ID_AJUSTES,
        volverEtiqueta: VOLVER_AJUSTES,
    });
}

function guardarXp(interaction) {
    const cambios = {};
    for (const c of CAMPOS_XP) {
        const texto = interaction.fields.getTextInputValue(c.id).trim();
        const valor = Number(texto);
        if (!texto || !Number.isInteger(valor) || valor < 0 || valor > c.max) {
            return resultado(interaction, {
                titulo: "❌ XP no válida",
                detalle: `«${c.label}» tiene que ser un número entero entre 0 y ${c.max}.`,
                color: COLOR_ERROR,
                volverId: ID_AJUSTES,
                volverEtiqueta: VOLVER_AJUSTES,
            });
        }
        cambios[`sonidos.${c.clave}`] = valor;
    }
    guildSettings.setManySettings(interaction.guildId, cambios);
    log.info(`${interaction.user.tag} cambió la XP de los sonidos en ${interaction.guildId}`);
    return resultado(interaction, {
        titulo: "✅ XP de los sonidos guardada",
        volverId: ID_AJUSTES,
        volverEtiqueta: VOLVER_AJUSTES,
    });
}

function guardarIntervalo(interaction) {
    const texto = interaction.fields.getTextInputValue("minutos").trim();
    const minutos = Number(texto);
    const volver = { volverId: "paneladmin_sonidos_eventos", volverEtiqueta: VOLVER_EVENTOS };
    if (!texto || !Number.isInteger(minutos) || minutos < 0 || minutos > 1440) {
        return resultado(interaction, {
            titulo: "❌ Intervalo no válido",
            detalle: "Escribe los minutos como un número entero entre 0 y 1440 (0 = sin espera).",
            color: COLOR_ERROR,
            ...volver,
        });
    }
    guildSettings.setSetting(interaction.guildId, "sonidos.eventos_minutos", minutos);
    return resultado(interaction, {
        titulo: "✅ Intervalo guardado",
        detalle: `Un evento suena como mucho cada **${minutos}** min.`,
        ...volver,
    });
}

/** Guarda la elección de un sonido para un evento, avisando en la pantalla de eventos. */
async function asignarEvento(interaction, evento, sonidoId) {
    const guildId = interaction.guildId;
    const sonido = sonidos.obtener(guildId, sonidoId);
    const volver = { volverId: "paneladmin_sonidos_eventos", volverEtiqueta: VOLVER_EVENTOS };
    if (!sonido) {
        await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction), ...volver }), {
            edicion: true,
        });
        return;
    }
    eventos.asociar(guildId, evento, sonido.id);
    log.info(`${interaction.user.tag} puso «${sonido.nombre}» al evento ${evento} en ${guildId}`);
    const aviso = `✅ **${limpio(sonido.nombre)}** suena con «${eventos.EVENTOS[evento]}».`;
    await responderPantallaAdmin(interaction, () => buildEventos(guildId, { aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

/** Los botones de ajustes que reparte adminPanel/sonidos.js. Devuelve true si era de aquí. */
async function handleAjustesButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    const gremio = gremioDe(interaction);
    const cambio = CAMBIOS_DE_SONIDO.exec(id);
    if (cambio) {
        const sonido = sonidos.obtener(guildId, cambio[2]);
        if (!sonido) {
            await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio, volverEtiqueta: VOLVER_HOME }), {
                edicion: true,
            });
            return true;
        }
        const modales = { volumen: modalVolumen, categoria: modalCategoria, roles: modalRoles };
        await interaction.showModal(modales[cambio[1]](sonido));
        return true;
    }
    const modales = {
        paneladmin_sonidos_horario: () => modalHorario(guildId),
        paneladmin_sonidos_fuera: () => modalFuera(guildId),
        paneladmin_sonidos_xp: () => modalXp(guildId),
        paneladmin_sonidos_intervalo: () => modalIntervalo(guildId),
    };
    if (modales[id]) {
        await interaction.showModal(modales[id]());
        return true;
    }
    if (id === ID_AJUSTES) {
        await responderPantallaAdmin(interaction, () => buildAjustes(guildId, { gremio }), { edicion: true });
        return true;
    }
    if (id === "paneladmin_sonidos_caos") return alternarCaos(interaction);
    if (id === "paneladmin_sonidos_eventos") {
        await responderPantallaAdmin(interaction, () => buildEventos(guildId, { gremio }), { edicion: true });
        return true;
    }
    if (id === "paneladmin_sonidos_ranking") return mostrarRanking(interaction);
    const quitar = /^paneladmin_sonidos_evento_quitar_(\w+)$/.exec(id);
    if (quitar) {
        if (eventos.quitar(guildId, quitar[1])) log.info(`${interaction.user.tag} quitó el sonido del evento ${quitar[1]} en ${guildId}`);
        await responderPantallaAdmin(interaction, () => buildEventos(guildId, { gremio }), { edicion: true });
        return true;
    }
    const elegir = /^paneladmin_sonidos_evento_(\w+?)_elegir_(\d+)$/.exec(id);
    if (elegir && eventos.EVENTOS[elegir[1]]) {
        await asignarEvento(interaction, elegir[1], elegir[2]);
        return true;
    }
    const asignar = /^paneladmin_sonidos_evento_(\w+?)(?:_p_(\d+))?$/.exec(id);
    if (asignar && eventos.EVENTOS[asignar[1]]) {
        const pagina = Number(asignar[2] || 0);
        await responderPantallaAdmin(interaction, () => buildElegirEvento(guildId, asignar[1], pagina, { gremio }), {
            edicion: true,
        });
        return true;
    }
    return false;
}

/** Enciende o apaga el modo caos, lo audita y avisa en Sonidos. */
async function alternarCaos(interaction) {
    const guildId = interaction.guildId;
    const activado = !guildSettings.getSettings(guildId).sonidos.caos;
    guildSettings.setSetting(guildId, "sonidos.caos", activado);
    caos.revisar(guildId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "sonidos.caos", details: { activado } });
    log.info(`${interaction.user.tag} ${activado ? "activó" : "desactivó"} el modo caos en ${guildId}`);
    const aviso = activado
        ? "✅ Modo caos activado: soltaré un sonido al azar cada 5–15 min si estoy en voz con alguien."
        : "✅ Modo caos desactivado.";
    await responderPantallaAdmin(interaction, () => buildSonidosHome(guildId, 0, { aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

async function mostrarRanking(interaction) {
    const presentes = await asegurar(interaction.guild);
    await responderPantallaAdmin(interaction, () => buildRanking(interaction.guildId, presentes, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

/** Resultado de cambiar una propiedad de un sonido (volumen, categoría o roles). */
async function guardarDeSonido(interaction, m, sonido) {
    const volver = { volverId: `paneladmin_sonidos_editar_${sonido.id}`, volverEtiqueta: "◀ Editar sonido" };
    const nombre = limpio(sonido.nombre);
    if (m[1] === "roles") {
        const roles = rolesElegidos(interaction.fields, "roles");
        ajustes.fijarRoles(sonido.id, roles);
        const detalle = roles.length
            ? `**${nombre}** solo para ${roles.map((r) => `<@&${r}>`).join(", ")}.`
            : `**${nombre}** vuelve a ser de todos.`;
        return resultado(interaction, { titulo: "✅ Roles guardados", detalle, ...volver });
    }
    const r =
        m[1] === "volumen"
            ? ajustes.fijarVolumen(interaction.guildId, sonido.id, interaction.fields.getTextInputValue("volumen"))
            : ajustes.fijarCategoria(interaction.guildId, sonido.id, interaction.fields.getTextInputValue("categoria"));
    if (!r.ok) {
        const titulo = m[1] === "volumen" ? "❌ No se pudo guardar el volumen" : "❌ No se pudo guardar la categoría";
        return resultado(interaction, { titulo, detalle: r.motivo, color: COLOR_ERROR, ...volver });
    }
    if (m[1] === "volumen") {
        return resultado(interaction, { titulo: "✅ Volumen guardado", detalle: `**${nombre}** suena al ${r.volumen} %.`, ...volver });
    }
    const detalle = r.categoria ? `**${nombre}** está en «${limpio(r.categoria)}».` : `**${nombre}** sin categoría.`;
    return resultado(interaction, { titulo: "✅ Categoría guardada", detalle, ...volver });
}

/** Los formularios de ajustes. Devuelve true si era de aquí. */
async function handleAjustesModal(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (id === "paneladmin_sonidos_modal_horario") {
        await guardarHorario(interaction);
        return true;
    }
    if (id === "paneladmin_sonidos_modal_xp") {
        await guardarXp(interaction);
        return true;
    }
    if (id === "paneladmin_sonidos_modal_fuera") {
        await guardarFuera(interaction);
        return true;
    }
    if (id === "paneladmin_sonidos_modal_intervalo") {
        await guardarIntervalo(interaction);
        return true;
    }
    const m = MODAL_DE_SONIDO.exec(id);
    if (!m) return false;
    const sonido = sonidos.obtener(guildId, m[2]);
    if (!sonido) {
        await resultado(interaction, {
            titulo: "❌ Ese sonido ya no existe",
            detalle: "Vuelve a Sonidos para ver la lista actual.",
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_HOME,
        });
        return true;
    }
    await guardarDeSonido(interaction, m, sonido);
    return true;
}

module.exports = { lineaCaos, lineaSilencio, buildEventos, buildRanking, handleAjustesButton, handleAjustesModal, asignarEvento };
