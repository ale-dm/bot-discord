// 🛡️ Pase de batalla en /paneladmin (#353): activar o desactivar el pase, cambiar el tope diario de cada categoría y lo que cuesta cada nivel,
// elegir el canal donde se anuncian las subidas de nivel (#344) y los objetos que dan algunos niveles (#364). Todo se aplica al momento (la
// XP por nivel también a la temporada en curso: los niveles ya cobrados se mantienen). Sin ajustes guardados, el pase se comporta como siempre.
// Las pantallas en Components V2 viven en paseVistas.js (#1368); aquí están las mismas reglas, permisos, auditoría y customId.
const catalogo = require("../repositorios/catalogo");
const guildSettings = require("../systems/guildSettings");
const { CATEGORIAS, ETIQUETAS, NIVEL_MAX } = require("../systems/pase/constantes");
const { ajustes } = require("../systems/pase/ajustes");
const { modalConCampos, auditar } = require("./common");
const { COLOR_ERROR, responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { ID_HOME, VOLVER_PASE, buildPaseHome, buildPromptCategorias, buildResultadoPase } = require("./paseVistas");

const TOPE_MAX = 100000;
const gremioDe = (interaction) => interaction.guild?.name || "";

const mostrarHome = (interaction) =>
    responderPantallaAdmin(interaction, () => buildPaseHome(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });

const resultado = (interaction, datos) =>
    responderFormulario(interaction, () => buildResultadoPase({ ...datos, gremio: gremioDe(interaction) }));

const resultadoEnPanel = (interaction, datos) =>
    responderPantallaAdmin(interaction, () => buildResultadoPase({ ...datos, gremio: gremioDe(interaction) }), {
        edicion: true,
    });

const modalTope = (categoria, guildId) =>
    modalConCampos(`paneladmin_pase_modal_tope_${categoria}`, `Tope diario: ${ETIQUETAS[categoria].slice(2)}`.slice(0, 45), [
        { id: "tope", label: `XP al día, 0 a ${TOPE_MAX}`.slice(0, 45), value: String(ajustes(guildId).topes[categoria]) },
    ]);

function modalCurva(guildId) {
    const cfg = ajustes(guildId);
    return modalConCampos("paneladmin_pase_modal_curva", "XP por nivel", [
        { id: "base", label: "XP del primer nivel (1 a 10000)", value: String(cfg.xpBase) },
        { id: "paso", label: "XP más en cada nivel (0 a 1000)", value: String(cfg.xpPaso) },
    ]);
}

function modalObjetos(guildId) {
    const cfg = ajustes(guildId);
    const actual = Object.entries(cfg.objetos)
        .map(([nivel, id]) => `${nivel}:${catalogo.objetoPorId(Number(id))?.nombre ?? ""}`)
        .join(", ");
    return modalConCampos("paneladmin_pase_modal_objetos", "Objetos por nivel", [
        {
            id: "objetos",
            label: "nivel:objeto, nivel:objeto (vacío = ninguno)",
            value: actual,
            required: false,
            paragraph: true,
            maxLength: 400,
        },
    ]);
}

/**
 * Lee «5:Candado, 10:Trampa para ladrones» y devuelve { nivel: id del objeto } o un error si un nivel no existe (1 a NIVEL_MAX), un objeto no
 * está en el catálogo o una línea no tiene el formato.
 * @returns {{ ok: true, objetos: object } | { ok: false, mensaje: string }}
 */
function leerObjetos(texto) {
    const objetos = {};
    for (const trozo of String(texto || "")
        .split(/[,\n]/)
        .map((t) => t.trim())
        .filter(Boolean)) {
        const m = /^(\d{1,2})\s*:\s*(.+)$/.exec(trozo);
        if (!m) return { ok: false, mensaje: `«${trozo}» no tiene el formato nivel:objeto (por ejemplo 10:Candado).` };
        const nivel = Number(m[1]);
        if (nivel < 1 || nivel > NIVEL_MAX) return { ok: false, mensaje: `El nivel ${nivel} no existe: del 1 al ${NIVEL_MAX}.` };
        const fila = catalogo.objetoPorNombre(m[2].trim());
        if (!fila) return { ok: false, mensaje: `No hay ningún objeto que se llame «${m[2].trim()}» en el catálogo.` };
        objetos[nivel] = fila.id;
    }
    return { ok: true, objetos };
}

/** Los botones del panel del pase. Devuelve true si era de aquí. */
async function handlePaseButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (id === ID_HOME) await mostrarHome(interaction);
    else if (id === "paneladmin_pase_activo") {
        const activo = !ajustes(guildId).activo;
        guildSettings.setSetting(guildId, "pase.activo", activo);
        auditar(interaction, "pase.activo", { activo });
        await mostrarHome(interaction);
    } else if (id === "paneladmin_pase_topes") {
        await responderPantallaAdmin(interaction, () => buildPromptCategorias({ gremio: gremioDe(interaction) }), {
            edicion: false,
            efimero: true,
        });
    } else if (id === "paneladmin_pase_curva") await interaction.showModal(modalCurva(guildId));
    else if (id === "paneladmin_pase_objetos") await interaction.showModal(modalObjetos(guildId));
    else return false;
    return true;
}

/** El menú de categoría de los topes → el formulario de ese tope. */
async function handlePaseStringSelect(interaction) {
    if (interaction.customId !== "paneladmin_pase_tope_sel") return false;
    const categoria = interaction.values[0];
    if (!CATEGORIAS[categoria]) {
        await resultadoEnPanel(interaction, {
            titulo: "❌ Esa categoría no existe",
            detalle: "Elige una de las categorías de la lista.",
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_PASE,
        });
    } else await interaction.showModal(modalTope(categoria, interaction.guildId));
    return true;
}

/** El selector del canal de anuncios (sin ninguno elegido, no se anuncia). */
async function handlePaseChannelSelect(interaction) {
    if (interaction.customId !== "paneladmin_pase_canal_select") return false;
    const canalId = interaction.values[0] || "";
    guildSettings.setSetting(interaction.guildId, "pase.canal_nivel", canalId);
    auditar(interaction, "pase.canal", { canalId });
    await mostrarHome(interaction);
    return true;
}

/** Un entero (solo dígitos) entre min y max, o null si no lo es (un campo vacío tampoco). */
const enteroEntre = (texto, min, max) => {
    const t = String(texto).trim();
    const n = Number(t);
    return /^\d+$/.test(t) && n >= min && n <= max ? n : null;
};

/** El formulario de un tope diario: guarda, audita y devuelve el resultado en V2. */
async function handleModalTope(interaction, categoria) {
    if (!CATEGORIAS[categoria]) {
        await resultado(interaction, {
            titulo: "❌ Esa categoría no existe",
            detalle: "Elige una de las categorías de la lista.",
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_PASE,
        });
        return;
    }
    const guildId = interaction.guildId;
    const valor = enteroEntre(interaction.fields.getTextInputValue("tope"), 0, TOPE_MAX);
    if (valor === null) {
        await resultado(interaction, {
            titulo: "❌ Tope no válido",
            detalle: `El tope es un número entero de 0 a ${TOPE_MAX}.`,
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_PASE,
        });
        return;
    }
    guildSettings.setSetting(guildId, `pase.tope_${categoria}`, valor);
    auditar(interaction, "pase.tope", { categoria, valor });
    await resultado(interaction, {
        titulo: "✅ Tope guardado",
        detalle: `Tope de ${ETIQUETAS[categoria]}: ${valor} XP al día.`,
        volverId: ID_HOME,
        volverEtiqueta: VOLVER_PASE,
    });
}

/** El formulario de la curva de niveles. */
async function handleModalCurva(interaction) {
    const guildId = interaction.guildId;
    const base = enteroEntre(interaction.fields.getTextInputValue("base"), 1, 10000);
    const paso = enteroEntre(interaction.fields.getTextInputValue("paso"), 0, 1000);
    if (base === null || paso === null) {
        await resultado(interaction, {
            titulo: "❌ Curva no válida",
            detalle: "La XP del primer nivel va de 1 a 10000 y la que se suma en cada nivel, de 0 a 1000.",
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_PASE,
        });
        return;
    }
    guildSettings.setManySettings(guildId, { "pase.xp_nivel_base": base, "pase.xp_nivel_paso": paso });
    auditar(interaction, "pase.curva", { base, paso });
    await resultado(interaction, {
        titulo: "✅ Curva guardada",
        detalle: `Cada nivel cuesta ${base} XP el primero y ${paso} más cada vez.`,
        volverId: ID_HOME,
        volverEtiqueta: VOLVER_PASE,
    });
}

/** El formulario de objetos por nivel. */
async function handleModalObjetos(interaction) {
    const guildId = interaction.guildId;
    const r = leerObjetos(interaction.fields.getTextInputValue("objetos"));
    if (!r.ok) {
        await resultado(interaction, {
            titulo: "❌ Objetos no válidos",
            detalle: r.mensaje,
            color: COLOR_ERROR,
            volverId: ID_HOME,
            volverEtiqueta: VOLVER_PASE,
        });
        return;
    }
    guildSettings.setSetting(guildId, "pase.objetos", Object.keys(r.objetos).length ? JSON.stringify(r.objetos) : "");
    auditar(interaction, "pase.objetos", { objetos: r.objetos });
    await resultado(interaction, {
        titulo: "✅ Objetos guardados",
        detalle: "Objetos por nivel actualizados.",
        volverId: ID_HOME,
        volverEtiqueta: VOLVER_PASE,
    });
}

/** Los formularios del pase: un tope, la curva de niveles y los objetos. Devuelve true si era de aquí. */
async function handlePaseModal(interaction) {
    const id = interaction.customId;
    const tope = /^paneladmin_pase_modal_tope_(\w+)$/.exec(id);
    if (tope) {
        await handleModalTope(interaction, tope[1]);
        return true;
    }
    if (id === "paneladmin_pase_modal_curva") {
        await handleModalCurva(interaction);
        return true;
    }
    if (id === "paneladmin_pase_modal_objetos") {
        await handleModalObjetos(interaction);
        return true;
    }
    return false;
}

module.exports = { buildPaseHome, leerObjetos, handlePaseButton, handlePaseStringSelect, handlePaseChannelSelect, handlePaseModal };
