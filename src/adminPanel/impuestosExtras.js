// Panel admin → Config Global → Impuestos, parte 2: 📊 tramos de una regla (#392), 🎯 meta comunitaria del bote (#415)
// y 💼 sueldo diario por rol (#416), ahora en filas V2 (#1350). Lo llama adminPanel/impuestos; ids modales,
// validaciones y auditoría siguen igual.
const { ButtonStyle } = require("discord.js");
const tramos = require("../systems/impuestos/tramos");
const meta = require("../systems/impuestos/meta");
const impuestos = require("../systems/impuestos");
const sueldos = require("../systems/sueldos");
const patrimonio = require("../systems/patrimonio");
const { simpleModal, modalConCampos, rolElegido, rolesElegidos, auditar } = require("./common");
const { fmtNumero } = require("../core/formato");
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

const PAGINAS_SUELDOS = "paneladmin_impuestos_sueldos_p_";
const PREFIJO_EDIT_SUELDO = "paneladmin_impuestos_sueldo_edit_";
const PRESUPUESTO_SUELDOS = 2400;
const SUELDOS_POR_PAGINA = 6; // cada fila lleva su botón y no pasa de 40 componentes con las filas de abajo
const INTRO_SUELDOS =
    "Cada día (hora de Madrid) quien tenga el rol cobra su sueldo en efectivo, con el impuesto de ingresos. Con varios roles con " +
    "sueldo, cobra la suma.";
const gremioDe = (interaction) => interaction.guild?.name || "";

const valor = (interaction, id) => interaction.fields.getTextInputValue(id).trim();
const numero = (texto) => Number(String(texto).replace(/[\s.]/g, "").replace(",", "."));

/** "desde 10.000 🪙: 20 %" por cada tramo de una regla (vacío si no tiene). */
function textoTramos(reglaId) {
    return tramos
        .tramosDe(reglaId)
        .map((t) => `desde ${fmtNumero(t.desde)} 🪙: ${t.porcentaje} %`)
        .join(" · ");
}

/** Resumen de la meta del bote para su fila en la pantalla de impuestos. */
function resumenMeta(guildId) {
    const m = meta.obtener(guildId);
    if (!m) return "Ninguna fijada.";
    const parte = `**${fmtNumero(m.meta)}** 🪙 → **${fmtNumero(m.recompensa)}** 🪙 por persona`;
    if (m.cumplida_en) return `${parte} · ✅ cumplida`;
    return `${parte} · bote ${fmtNumero(impuestos.boteTotal(guildId))} / ${fmtNumero(m.meta)} 🪙`;
}

const datosSueldo = (s) => ({ titulo: `<@&${s.roleId}>`, resumen: `**${fmtNumero(s.cantidad)}** 🪙 al día` });
const textoSueldo = (s) => `### <@&${s.roleId}>\n-# **${fmtNumero(s.cantidad)}** 🪙 al día`;
const OPCIONES_PAGINA_SUELDOS = { tamano: SUELDOS_POR_PAGINA, presupuesto: PRESUPUESTO_SUELDOS, textoDe: textoSueldo };
const filaDeSueldo = (s) =>
    fila({
        ...datosSueldo(s),
        boton: boton(`${PREFIJO_EDIT_SUELDO}${s.roleId}`, "✏️ Editar", ButtonStyle.Primary),
    });

function buildSueldos(guildId, aviso = "", pagina = 0, gremio = "") {
    const lista = sueldos.listar(guildId);
    const pag = paginarFilasAdmin(lista, pagina, OPCIONES_PAGINA_SUELDOS);
    const filas = [
        filaBotones(
            boton("paneladmin_impuestos_sueldo_fijar", "✏️ Fijar sueldo", ButtonStyle.Primary),
            boton("paneladmin_impuestos_home", "◀ Impuestos", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_SUELDOS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 💼 Sueldo diario por rol",
        tituloDibujo: "SUELDO DIARIO POR ROL",
        detalle: "Sueldo en efectivo de cada rol",
        gremio,
        bloques: [aviso, INTRO_SUELDOS, ...(lista.length ? [] : ["No hay ningún sueldo."])].filter(Boolean),
        elementos: pag.items.map(filaDeSueldo),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

const FORMULARIOS = {
    paneladmin_impuestos_exentos: () =>
        modalConCampos("paneladmin_impuestos_exentos_modal", "Roles exentos del patrimonio", [
            {
                id: "roles",
                label: "Roles exentos (ninguno = quitar todos)",
                tipo: "rol",
                multiple: true,
                valores: patrimonio.configuracion().rolesExentos,
                required: false,
            },
        ]),
    paneladmin_impuestos_tramo: () =>
        simpleModal("paneladmin_impuestos_tramo_modal", "Tramo de una regla", [
            { id: "regla", label: "ID de la regla de ingreso" },
            { id: "desde", label: "El tramo empieza en (monedas)", placeholder: "10000" },
            { id: "porcentaje", label: "Porcentaje (vacío = quitar el tramo)", required: false },
        ]),
    paneladmin_impuestos_meta: () =>
        simpleModal("paneladmin_impuestos_meta_modal", "Meta comunitaria del bote", [
            { id: "meta", label: "Meta: monedas en el bote (0 = quitarla)", placeholder: "100000" },
            { id: "recompensa", label: "Recompensa por persona", placeholder: "500", required: false },
        ]),
    paneladmin_impuestos_sueldo_fijar: () => modalSueldo(),
};

function modalSueldo(roleId = null, cantidad = null) {
    return modalConCampos("paneladmin_impuestos_sueldo_modal", "Sueldo diario de un rol", [
        { id: "rol", label: "Rol", tipo: "rol", ...(roleId ? { valor: roleId } : {}) },
        {
            id: "cantidad",
            label: "Monedas al día (0 = quitar)",
            placeholder: "200",
            ...(cantidad !== null ? { value: String(cantidad) } : {}),
        },
    ]);
}

async function mostrarSueldos(interaction, pagina) {
    await responderPantallaAdmin(interaction, () => buildSueldos(interaction.guildId, "", pagina, gremioDe(interaction)), {
        edicion: true,
    });
    return true;
}

async function mostrarSueldosConAviso(interaction, aviso, pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildSueldos(interaction.guildId, aviso, pagina, gremioDe(interaction)), {
        edicion: true,
    });
    return true;
}

async function abrirModalEditarSueldo(interaction, roleId) {
    const s = sueldos.listar(interaction.guildId).find((x) => x.roleId === roleId);
    if (!s) return mostrarSueldosConAviso(interaction, "❌ Ese rol ya no tiene sueldo.");
    await interaction.showModal(modalSueldo(s.roleId, s.cantidad));
    return true;
}

async function botonSueldos(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_impuestos_sueldos") return mostrarSueldos(interaction, 0);
    const paginaSueldos = paginaDeId(PAGINAS_SUELDOS, id);
    if (paginaSueldos !== null) return mostrarSueldos(interaction, paginaSueldos);
    if (id.startsWith(PREFIJO_EDIT_SUELDO)) {
        const roleId = id.slice(PREFIJO_EDIT_SUELDO.length);
        if (roleId) return abrirModalEditarSueldo(interaction, roleId);
    }
    if (FORMULARIOS[id]) {
        await interaction.showModal(FORMULARIOS[id]());
        return true;
    }
    return false;
}

async function guardarTramo(interaction) {
    const reglaId = parseInt(valor(interaction, "regla"), 10);
    const desde = numero(valor(interaction, "desde"));
    const pct = valor(interaction, "porcentaje");
    if (!pct) {
        const ok = tramos.quitarTramo(interaction.guildId, reglaId, desde);
        if (ok) auditar(interaction, "impuestos.tramo.quitar", { reglaId, desde });
        return ok ? "✅ Tramo quitado." : "❌ Esa regla no tiene un tramo que empiece ahí.";
    }
    const r = tramos.ponerTramo(interaction.guildId, reglaId, desde, numero(pct));
    if (r.ok) auditar(interaction, "impuestos.tramo.poner", { reglaId, desde, porcentaje: numero(pct) });
    return r.mensaje;
}

async function guardarMeta(interaction) {
    const m = numero(valor(interaction, "meta"));
    if (m === 0) {
        meta.quitar(interaction.guildId);
        auditar(interaction, "impuestos.meta.quitar", {});
        return "✅ Meta quitada.";
    }
    const r = meta.fijar(interaction.guildId, m, numero(valor(interaction, "recompensa") || "0"));
    if (r.ok) auditar(interaction, "impuestos.meta.fijar", { meta: m });
    return r.mensaje;
}

async function responderSueldos(interaction, aviso, pagina = 0) {
    await responderFormulario(interaction, () => buildSueldos(interaction.guildId, aviso, pagina, gremioDe(interaction)));
    return true;
}

function paginaDeSueldo(guildId, roleId) {
    return paginaDeItemAdmin(sueldos.listar(guildId), (s) => s.roleId === roleId, OPCIONES_PAGINA_SUELDOS);
}

async function guardarSueldo(interaction) {
    const roleId = rolElegido(interaction.fields, "rol");
    if (!roleId) return responderSueldos(interaction, "❌ Elige un rol.");
    const cantidad = numero(valor(interaction, "cantidad"));
    const r = sueldos.fijar(interaction.guildId, roleId, cantidad);
    if (r.ok) auditar(interaction, "sueldo.fijar", { roleId, cantidad });
    const pagina = r.ok ? paginaDeSueldo(interaction.guildId, roleId) : 0;
    return responderSueldos(interaction, r.mensaje, pagina);
}

/** Guarda los roles exentos del impuesto de patrimonio (#397): siguen cobrando el interés. */
async function guardarExentos(interaction) {
    const rolesExentos = rolesElegidos(interaction.fields, "roles");
    const r = patrimonio.guardarConfiguracion({ ...patrimonio.configuracion(), rolesExentos });
    if (!r.ok) return `❌ ${r.mensaje}`;
    auditar(interaction, "impuestos.patrimonio.exentos", { rolesExentos });
    return rolesExentos.length ? `✅ Exentos del impuesto: ${rolesExentos.map((x) => `<@&${x}>`).join(" ")}.` : "✅ Ningún rol exento.";
}

module.exports = {
    textoTramos,
    resumenMeta,
    buildSueldos,
    boton: botonSueldos,
    guardarTramo,
    guardarMeta,
    guardarSueldo,
    guardarExentos,
};
