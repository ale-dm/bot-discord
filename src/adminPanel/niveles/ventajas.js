// Panel admin → Niveles → 🎁 Ventajas (#789, #1352): ver y cambiar los escalones (nivel:valor) de cada ventaja por
// nivel, en filas de Components V2 con su botón y paginadas, más el selector de siempre. Mismos ids, modales,
// validaciones y auditoría; los formularios vuelven a la página de la ventaja con su aviso.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const ventajas = require("../../systems/ventajas");
const adminAudit = require("../../systems/adminAudit");
const { simpleModal } = require("../common");
const { efimero } = require("../../discord/respuestas");
const {
    pantallaAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton: botonAdmin,
    fila,
    filaBotones,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
    filaPaginasTexto,
    paginaDeId,
} = require("../pantallaAdmin");

const ID_SELECT = "paneladmin_levels_ventaja_sel";
const PREFIJO_MODAL = "paneladmin_levels_ventaja_modal_";
const PREFIJO_EDITAR = "paneladmin_levels_ventaja_edit_";
const LINEA_PAGINAS = "paneladmin_levels_ventajas_p_";
const AYUDA =
    "Elige una ventaja para cambiar sus escalones. Se escriben como `nivel:valor` separados por comas; si lo dejas vacío, vuelve a los valores por defecto.";
const OPCIONES_VENTAJAS = {
    tamano: 6,
    presupuesto: 2000,
    textoDe: (item) => textoFilaAdmin({ titulo: item.titulo, resumen: item.resumen }).length,
};
const gremioDe = (interaction) => interaction.guild?.name || "";
const textoPlano = (escalones) => escalones.map(([nivel, valor]) => `${nivel}:${valor}`).join(", ");

function opcionesVentajas(guildId, claves = Object.keys(ventajas.VENTAJAS)) {
    return claves.map((clave) => {
        const ventaja = ventajas.VENTAJAS[clave];
        return {
            label: ventaja.nombre.slice(0, 100),
            value: clave,
            description: ventajas.describirEscalones(clave, ventajas.escalonesDe(guildId, clave)).slice(0, 100),
        };
    });
}

function itemsVentajas(guildId) {
    return Object.entries(ventajas.VENTAJAS).map(([clave, ventaja]) => ({
        clave,
        titulo: `🎁 ${ventaja.nombre}`,
        resumen: ventajas.describirEscalones(clave, ventajas.escalonesDe(guildId, clave)),
    }));
}

const filaVentaja = (item) =>
    fila({
        titulo: item.titulo,
        resumen: item.resumen,
        boton: botonAdmin(`${PREFIJO_EDITAR}${item.clave}`, "✏️ Editar", ButtonStyle.Primary),
    });

/** Pantalla V2 de ventajas: una fila por ventaja con su botón, selector de todas y paginación. */
function buildVentajas(guildId, { pagina = 0, aviso = "", gremio = "" } = {}) {
    const items = itemsVentajas(guildId);
    const pag = paginarFilasAdmin(items, pagina, OPCIONES_VENTAJAS);
    const todas = Object.keys(ventajas.VENTAJAS);
    // Con más de 25 ventajas el desplegable no cabe: muestra las de la página actual y el resto sale en otras páginas.
    const clavesSelect = todas.length <= 25 ? todas : pag.items.map((item) => item.clave);
    const opciones = opcionesVentajas(guildId, clavesSelect);
    const filas = [];
    if (opciones.length) {
        const select = new StringSelectMenuBuilder().setCustomId(ID_SELECT).setPlaceholder("Elige una ventaja").addOptions(opciones);
        filas.push(new ActionRowBuilder().addComponents(select));
    }
    filas.push(
        filaBotones(
            botonAdmin("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
            botonAdmin("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    );
    const paginas = filaPaginasTexto(LINEA_PAGINAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 🎁 Ventajas por nivel",
        tituloDibujo: "VENTAJAS POR NIVEL",
        detalle: "Escalones por nivel que da cada ventaja",
        gremio,
        bloques: [aviso, AYUDA].filter(Boolean),
        elementos: pag.items.map(filaVentaja),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

async function vistaVentajas(interaction, pagina = 0, aviso = "") {
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(interaction, () => buildVentajas(interaction.guildId, { pagina, aviso, gremio }), { edicion: true });
    return true;
}

async function boton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_levels_ventajas") return vistaVentajas(interaction, 0);
    const pagina = paginaDeId(LINEA_PAGINAS, id);
    if (pagina !== null) return vistaVentajas(interaction, pagina);
    if (id.startsWith(PREFIJO_EDITAR)) return abrirModalVentaja(interaction, id.slice(PREFIJO_EDITAR.length));
    return false;
}

/** Abre el formulario de una ventaja con sus escalones actuales (desde el selector o desde su fila). */
async function abrirModalVentaja(interaction, clave) {
    const ventaja = ventajas.VENTAJAS[clave];
    if (!ventaja) {
        await interaction.reply(efimero("Esa ventaja no existe."));
        return true;
    }
    const actuales = textoPlano(ventajas.escalonesDe(interaction.guildId, clave));
    await interaction.showModal(
        simpleModal(`${PREFIJO_MODAL}${clave}`, `🎁 ${ventaja.nombre}`.slice(0, 45), [
            {
                id: "escalones",
                label: "Escalones: nivel:valor (vacío = defecto)",
                placeholder: "12:5, 20:10",
                value: actuales,
                paragraph: true,
                maxLength: 200,
            },
        ]),
    );
    return true;
}

/** Al elegir una ventaja en el selector se abre su formulario con los escalones actuales. */
async function selectTexto(interaction) {
    if (interaction.customId !== ID_SELECT) return false;
    return abrirModalVentaja(interaction, interaction.values[0]);
}

async function modal(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO_MODAL)) return false;
    const clave = id.slice(PREFIJO_MODAL.length);
    const ventaja = ventajas.VENTAJAS[clave];
    if (!ventaja) {
        await interaction.reply(efimero("Esa ventaja no existe."));
        return true;
    }
    const guildId = interaction.guildId;
    const gremio = gremioDe(interaction);
    const responder = (aviso) => {
        const pagina = paginaDeItemAdmin(itemsVentajas(guildId), (item) => item.clave === clave, OPCIONES_VENTAJAS);
        return responderFormulario(interaction, () => buildVentajas(guildId, { pagina, aviso, gremio }));
    };
    const texto = interaction.fields.getTextInputValue("escalones").trim();
    if (!texto) {
        ventajas.restablecerEscalones(guildId, clave);
        adminAudit.logAdminAction({
            guildId,
            actorId: interaction.user.id,
            action: "xp.ventaja.reset",
            details: { ventaja: clave },
        });
        await responder(`✅ **${ventaja.nombre}** vuelve a sus escalones por defecto.`);
        return true;
    }
    const escalones = ventajas.parsearEscalones(texto);
    if (!escalones) {
        await responder("❌ Escalones inválidos. Usa `nivel:valor` enteros positivos, con niveles crecientes (ejemplo: `12:5, 20:10`).");
        return true;
    }
    ventajas.guardarEscalones(guildId, clave, escalones);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "xp.ventaja.set",
        details: { ventaja: clave, escalones },
    });
    await responder(`✅ **${ventaja.nombre}**: ${ventajas.describirEscalones(clave, escalones)}.`);
    return true;
}

module.exports = { boton, modal, selectTexto };
