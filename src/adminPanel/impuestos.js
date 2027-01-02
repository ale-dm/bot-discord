// Panel admin → Config Global → Impuestos: reglas de impuesto del motor (F-EC-06a), tramos, meta del bote,
// patrimonio y sueldos por filas en Components V2 (#1350), con cabecera dibujada y vuelta a Config Global y al panel.
// Ver systems/impuestos.js. Modales, validaciones, ids y auditoría siguen igual.
const { ButtonStyle } = require("discord.js");
const impuestos = require("../systems/impuestos");
const dinero = require("../systems/dinero");
const adminAudit = require("../systems/adminAudit");
const patrimonio = require("../systems/patrimonio");
const { simpleModal, modalConCampos, SI_NO, opcionElegida } = require("./common");
const { fmtNumero, recortar } = require("../core/formato");
const {
    pantallaAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginaDeId,
    paginarFilasAdmin,
    paginaDeItemAdmin,
} = require("./pantallaAdmin");
const extras = require("./impuestosExtras");

const PAGINAS_IMPUESTOS = "paneladmin_impuestos_home_p_";
const PREFIJO_TOGGLE_REGLA = "paneladmin_impuestos_toggle_";
const PRESUPUESTO_REGLAS = 2200;
const REGLAS_POR_PAGINA = 4; // con cabecera, aviso, meta y 3 filas de botones no pasa de 40 componentes
const gremioDe = (interaction) => interaction.guild?.name || "";

// Opciones de los desplegables: las mismas que valida el manejador.
const BASES = [
    { label: "Ingreso (lo que entra)", value: "ingreso" },
    { label: "Compra (en la tienda)", value: "compra" },
];
const DESTINOS = [
    { label: "Bote (se reparte)", value: "bote" },
    { label: "Sumidero (desaparece)", value: "sumidero" },
];
const TIPOS_REGLA = [
    { label: "General (todos los ingresos)", value: "general" },
    ...Object.keys(dinero.TIPOS)
        .filter((tipo) => !impuestos.TIPOS_EXCLUIDOS.includes(tipo))
        .map((tipo) => ({ label: String(dinero.TIPOS[tipo]).slice(0, 100), value: tipo })),
];

const ambitoRegla = (r) => {
    if (r.base === "compra") return "compra";
    return r.tipoMovimiento ? `ingreso: ${dinero.TIPOS[r.tipoMovimiento] || r.tipoMovimiento}` : "ingreso: general";
};

/** Titular y resumen de una regla para su fila: estado, ámbito, porcentaje, destino y tramos. */
function datosRegla(r) {
    const destino = r.destino === "bote" ? "→ bote" : "→ desaparece";
    const porTramos = recortar(extras.textoTramos(r.id), 400);
    return {
        titulo: `${r.activo ? "🟢" : "🔴"} Regla \`#${r.id}\` · ${ambitoRegla(r)}`,
        resumen: [`**${r.porcentaje} %** ${destino}`, porTramos ? `📊 ${porTramos}` : "📊 Sin tramos"],
    };
}

const textoFilaRegla = (r) => {
    const { titulo, resumen } = datosRegla(r);
    return `### ${titulo}\n${resumen.map((linea) => `-# ${linea}`).join("\n")}`;
};

const OPCIONES_PAGINA_REGLAS = { tamano: REGLAS_POR_PAGINA, presupuesto: PRESUPUESTO_REGLAS, textoDe: textoFilaRegla };

const filaRegla = (r) => {
    const { titulo, resumen } = datosRegla(r);
    const accion = r.activo
        ? boton(`${PREFIJO_TOGGLE_REGLA}${r.id}`, "🔁 Desactivar", ButtonStyle.Secondary)
        : boton(`${PREFIJO_TOGGLE_REGLA}${r.id}`, "🔁 Activar", ButtonStyle.Secondary);
    return fila({ titulo, resumen, boton: accion });
};

function filaMeta(guildId) {
    return fila({
        titulo: "🎯 Meta del bote",
        resumen: extras.resumenMeta(guildId),
        boton: boton("paneladmin_impuestos_meta", "✏️ Editar", ButtonStyle.Secondary),
    });
}

const INTRO_IMPUESTOS =
    "Reglas de impuesto del servidor: sobre **ingresos** (general, o limitada a un tipo concreto) o sobre **compras** " +
    "en la tienda. Si hay una regla general de ingreso y otra específica para el mismo tipo, gana la específica.";

function buildImpuestosHome(guildId, pagina = 0, aviso = "", gremio = "") {
    impuestos.asegurarReglaPorDefecto(guildId); // para no mostrar "ninguna regla" cuando ya hay una de hecho (la de por defecto)
    const reglas = impuestos.listarReglas(guildId);
    const pag = paginarFilasAdmin(reglas, pagina, OPCIONES_PAGINA_REGLAS);
    const bloques = [
        aviso,
        INTRO_IMPUESTOS,
        `💰 Bote acumulado: **${fmtNumero(impuestos.boteTotal(guildId))}**`,
        ...(reglas.length ? [] : ["No hay ninguna regla todavía."]),
    ].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_impuestos_add", "➕ Añadir regla", ButtonStyle.Primary),
            boton("paneladmin_impuestos_toggle", "🔁 Activar/desactivar", ButtonStyle.Secondary),
            boton("paneladmin_impuestos_remove", "🗑️ Quitar", ButtonStyle.Danger),
            boton("paneladmin_impuestos_tramo", "📊 Tramos", ButtonStyle.Secondary),
            boton("paneladmin_impuestos_home", "🔄 Refrescar", ButtonStyle.Success),
        ),
        filaBotones(
            boton("paneladmin_impuestos_patrimonio", "🏦 Patrimonio", ButtonStyle.Primary),
            boton("paneladmin_impuestos_sueldos", "💼 Sueldos", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "◀ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_IMPUESTOS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🏛️ Motor de impuestos",
        tituloDibujo: "MOTOR DE IMPUESTOS",
        detalle: "Reglas, tramos, meta y sueldos",
        gremio,
        bloques,
        elementos: [filaMeta(guildId), ...pag.items.map(filaRegla)],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

function filaPatrimonio(titulo, resumen, botonFila = null) {
    return fila({ titulo, resumen, boton: botonFila });
}

function buildPatrimonio(gremio = "", aviso = "") {
    const c = patrimonio.configuracion();
    const intro =
        "Cada persona tiene su propio ciclo: cada **" +
        c.dias +
        " días** paga primero el interés de su banco y después el impuesto, sobre lo que pasa del umbral. La base del " +
        "impuesto es el banco más lo pagado por sus negocios. Lo que no se pueda pagar del banco no se cobra.";
    const exentos = c.rolesExentos.length ? c.rolesExentos.map((r) => `<@&${r}>`).join(" ") : "Ninguno (siguen cobrando el interés)";
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🏦 Impuesto de patrimonio",
        tituloDibujo: "IMPUESTO DE PATRIMONIO",
        detalle: "Umbral, interés, ciclo y roles exentos",
        gremio,
        bloques: [aviso, intro].filter(Boolean),
        elementos: [
            filaPatrimonio(
                "📊 Umbral e impuesto",
                [`Umbral: **${fmtNumero(c.umbral)}** 🪙`, `Impuesto: **${c.porcentaje} %** sobre el exceso`],
                boton("paneladmin_impuestos_patrimonio_edit", "✏️ Editar", ButtonStyle.Primary),
            ),
            filaPatrimonio("🏦 Interés y ciclo", [`Interés: **${c.interes} %** sobre el banco`, `Cada **${c.dias} días**`]),
            filaPatrimonio("🎯 Destino", c.destino === "bote" ? "→ bote" : "→ desaparece"),
            filaPatrimonio(
                "🎭 Roles exentos del impuesto",
                exentos,
                boton("paneladmin_impuestos_exentos", "🎭 Roles exentos", ButtonStyle.Secondary),
            ),
        ],
        filas: [
            filaBotones(
                boton("paneladmin_impuestos_home", "◀ Impuestos", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

function formularioPatrimonio() {
    const c = patrimonio.configuracion();
    return modalConCampos("paneladmin_impuestos_patrimonio_modal", "Editar impuesto de patrimonio", [
        { id: "umbral", label: "Umbral (monedas)", value: String(c.umbral) },
        { id: "porcentaje", label: "Impuesto (% sobre el exceso)", value: String(c.porcentaje) },
        { id: "interes", label: "Interés semanal (% del banco)", value: String(c.interes) },
        { id: "dias", label: "Cada cuántos días", value: String(c.dias) },
        { id: "destino", label: "Destino", tipo: "opciones", opciones: DESTINOS, valor: c.destino },
    ]);
}

const modalAnadir = () =>
    modalConCampos("paneladmin_impuestos_add_modal", "Añadir regla de impuesto", [
        { id: "base", label: "Base", tipo: "opciones", opciones: BASES },
        {
            id: "tipo",
            label: "Tipo de movimiento (solo ingreso)",
            tipo: "opciones",
            opciones: TIPOS_REGLA,
            valor: "general",
            required: false,
        },
        { id: "porcentaje", label: "Porcentaje (0-100)", placeholder: "5" },
        { id: "destino", label: "Destino", tipo: "opciones", opciones: DESTINOS, valor: "bote", required: false },
    ]);

const modalQuitar = () =>
    simpleModal("paneladmin_impuestos_remove_modal", "Quitar regla", [
        { id: "id", label: "ID de la regla (el número tras el #)", placeholder: "3" },
    ]);

const modalActivar = (idRegla = null, activa = null) =>
    modalConCampos("paneladmin_impuestos_toggle_modal", "Activar/desactivar regla", [
        {
            id: "id",
            label: "ID de la regla",
            placeholder: "3",
            ...(idRegla !== null ? { value: String(idRegla) } : {}),
        },
        {
            id: "activo",
            label: "¿Activa?",
            tipo: "radio",
            opciones: SI_NO,
            ...(activa !== null ? { valor: activa ? "si" : "no" } : {}),
        },
    ]);

async function mostrarImpuestos(interaction, pagina) {
    await responderPantallaAdmin(interaction, () => buildImpuestosHome(interaction.guildId, pagina, "", gremioDe(interaction)), {
        edicion: true,
    });
    return true;
}

async function mostrarPatrimonio(interaction) {
    await responderPantallaAdmin(interaction, () => buildPatrimonio(gremioDe(interaction)), { edicion: true });
    return true;
}

async function mostrarImpuestosConAviso(interaction, guildId, aviso, pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildImpuestosHome(guildId, pagina, aviso, gremioDe(interaction)), { edicion: true });
    return true;
}

async function abrirModalToggleRegla(interaction, idRegla) {
    const regla = impuestos.listarReglas(interaction.guildId).find((r) => r.id === idRegla);
    if (!regla) {
        return mostrarImpuestosConAviso(interaction, interaction.guildId, `❌ No hay ninguna regla #${idRegla} en este servidor.`);
    }
    await interaction.showModal(modalActivar(regla.id, !regla.activo));
    return true;
}

async function handleImpuestosButton(interaction) {
    const id = interaction.customId;
    if (await extras.boton(interaction)) return true;
    if (id === "paneladmin_impuestos_home") return mostrarImpuestos(interaction, 0);
    const paginaImpuestos = paginaDeId(PAGINAS_IMPUESTOS, id);
    if (paginaImpuestos !== null) return mostrarImpuestos(interaction, paginaImpuestos);
    const idReglaBoton = paginaDeId(PREFIJO_TOGGLE_REGLA, id);
    if (idReglaBoton !== null) return abrirModalToggleRegla(interaction, idReglaBoton);
    if (id === "paneladmin_impuestos_patrimonio") return mostrarPatrimonio(interaction);
    const modales = {
        paneladmin_impuestos_patrimonio_edit: formularioPatrimonio,
        paneladmin_impuestos_add: modalAnadir,
        paneladmin_impuestos_remove: modalQuitar,
        paneladmin_impuestos_toggle: () => modalActivar(),
    };
    if (modales[id]) {
        await interaction.showModal(modales[id]());
        return true;
    }
    return false;
}

async function responderImpuestos(interaction, guildId, aviso, pagina = 0) {
    await responderFormulario(interaction, () => buildImpuestosHome(guildId, pagina, aviso, gremioDe(interaction)));
    return true;
}

function paginaDeRegla(guildId, idRegla) {
    return paginaDeItemAdmin(impuestos.listarReglas(guildId), (r) => r.id === idRegla, OPCIONES_PAGINA_REGLAS);
}

async function responderPatrimonio(interaction, aviso) {
    await responderFormulario(interaction, () => buildPatrimonio(gremioDe(interaction), aviso));
    return true;
}

async function anadirReglaModal(interaction) {
    const guildId = interaction.guildId;
    const base = opcionElegida(interaction.fields, "base").toLowerCase();
    if (!["ingreso", "compra"].includes(base)) {
        return responderImpuestos(interaction, guildId, "❌ La base tiene que ser `ingreso` o `compra`.");
    }
    const tipoRaw = opcionElegida(interaction.fields, "tipo");
    const tipoMovimiento = base === "ingreso" && tipoRaw && tipoRaw !== "general" ? tipoRaw : null;
    if (tipoMovimiento && !dinero.TIPOS[tipoMovimiento]) {
        return responderImpuestos(
            interaction,
            guildId,
            `❌ "${tipoMovimiento}" no es un tipo de movimiento válido. Tipos: ${Object.keys(dinero.TIPOS).join(", ")}.`,
        );
    }
    const porcentaje = Number(interaction.fields.getTextInputValue("porcentaje").trim());
    if (!Number.isFinite(porcentaje) || porcentaje <= 0 || porcentaje > 100) {
        return responderImpuestos(interaction, guildId, "❌ El porcentaje tiene que ser un número entre 0 y 100.");
    }
    const destinoRaw = opcionElegida(interaction.fields, "destino").toLowerCase();
    const destino = destinoRaw === "sumidero" ? "sumidero" : "bote";
    const regla = impuestos.anadirRegla(guildId, { base, tipoMovimiento, porcentaje, destino });
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.add", details: regla });
    return responderImpuestos(interaction, guildId, `✅ Regla #${regla.id} añadida.`);
}

async function patrimonioModal(interaction) {
    const guildId = interaction.guildId;
    const f = (campo) => interaction.fields.getTextInputValue(campo).trim();
    const r = patrimonio.guardarConfiguracion({
        umbral: f("umbral"),
        porcentaje: f("porcentaje"),
        interes: f("interes"),
        dias: f("dias"),
        destino: opcionElegida(interaction.fields, "destino"),
    });
    if (!r.ok) return responderPatrimonio(interaction, `❌ ${r.mensaje}`);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.patrimonio", details: r.cfg });
    return responderPatrimonio(interaction, "✅ Impuesto de patrimonio guardado.");
}

async function quitarReglaModal(interaction) {
    const guildId = interaction.guildId;
    const idRegla = Number(interaction.fields.getTextInputValue("id").trim());
    const ok = impuestos.quitarRegla(guildId, idRegla);
    if (!ok) return responderImpuestos(interaction, guildId, `❌ No hay ninguna regla #${idRegla} en este servidor.`);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.remove", details: { id: idRegla } });
    return responderImpuestos(interaction, guildId, `✅ Regla #${idRegla} borrada.`);
}

async function activarReglaModal(interaction) {
    const guildId = interaction.guildId;
    const idRegla = Number(interaction.fields.getTextInputValue("id").trim());
    const activo = /^(s|si|sí|y|yes|1)$/i.test(interaction.fields.getRadioGroup("activo"));
    const ok = impuestos.activarRegla(guildId, idRegla, activo);
    if (!ok) return responderImpuestos(interaction, guildId, `❌ No hay ninguna regla #${idRegla} en este servidor.`);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.toggle", details: { id: idRegla, activo } });
    const pagina = paginaDeRegla(guildId, idRegla);
    return responderImpuestos(interaction, guildId, `✅ Regla #${idRegla} ${activo ? "activada" : "desactivada"}.`, pagina);
}

async function handleImpuestosModal(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_impuestos_add_modal") return anadirReglaModal(interaction);
    if (id === "paneladmin_impuestos_patrimonio_modal") return patrimonioModal(interaction);
    if (id === "paneladmin_impuestos_remove_modal") return quitarReglaModal(interaction);
    if (id === "paneladmin_impuestos_toggle_modal") return activarReglaModal(interaction);
    if (id === "paneladmin_impuestos_tramo_modal") {
        return responderImpuestos(interaction, interaction.guildId, await extras.guardarTramo(interaction));
    }
    if (id === "paneladmin_impuestos_meta_modal") {
        return responderImpuestos(interaction, interaction.guildId, await extras.guardarMeta(interaction));
    }
    if (id === "paneladmin_impuestos_exentos_modal") {
        return responderPatrimonio(interaction, await extras.guardarExentos(interaction));
    }
    if (id === "paneladmin_impuestos_sueldo_modal") return extras.guardarSueldo(interaction);
    return false;
}

module.exports = { handleImpuestosButton, handleImpuestosModal, buildImpuestosHome, buildPatrimonio };
