// 🔐 Config Global → ACL de comandos y salas (#1356): pantalla V2 con una fila por regla, paginada por presupuesto,
// más la fila para abrir el formulario de siempre y vuelta a Config Global y al panel. Se conservan los mismos ids,
// formulario, permisos, reglas y auditoría.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const {
    pantallaAdmin,
    responderPantallaAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PAGINAS_ACL = "paneladmin_cfg_acl_p_";
const MAX_POR_PAGINA = 8;
const PRESUPUESTO_ACL = 2200;
const gremioDe = (interaction) => interaction.guild?.name || "";

const EXPLICACION =
    "Habilita o restringe comandos y salas por canal y rol (escribe la clave: casino, pase, invitaciones, avisos, " +
    "presentacion, cumpleaños, favoritos, bingo, poker, carreras, torneo…; pase, avisos, presentacion, cumpleaños y " +
    "favoritos son partes de /perfil e invitaciones de 💰 Economía).";

/** Titular y resumen de una regla con su estado, canales y roles permitidos. */
function datosRegla(r) {
    const canales = r.allowedChannels.length
        ? `${r.allowedChannels.length} ${r.allowedChannels.length === 1 ? "canal" : "canales"}`
        : "todos los canales";
    const roles = r.allowedRoles.length ? `${r.allowedRoles.length} ${r.allowedRoles.length === 1 ? "rol" : "roles"}` : "todos los roles";
    return {
        titulo: `🔐 ${r.command}`,
        resumen: [`${r.enabled ? "**Habilitado**" : "**Desactivado**"} · ${canales} · ${roles}`],
    };
}

const textoFilaRegla = (r) => textoFilaAdmin(datosRegla(r));
const OPCIONES_ACL = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_ACL, textoDe: textoFilaRegla };

const filaRegla = (r) => fila(datosRegla(r));

const filaEditar = () =>
    fila({
        titulo: "✏️ Editar una regla",
        resumen: "Escribe el comando o sala y sus canales y roles; si ya existe, se actualiza.",
        boton: boton("paneladmin_cfg_acl_edit", "✏️ Editar regla", ButtonStyle.Primary),
    });

/** Pantalla V2 de 🔐 ACL: fila de edición, una fila por regla paginada y vuelta a Config Global y al panel. */
function buildAclPanel(guildId, pagina = 0, { gremio = "", aviso = "" } = {}) {
    const reglas = guildSettings.listCommandAcl(guildId);
    const pag = paginarFilasAdmin(reglas, pagina, OPCIONES_ACL);
    const bloques = [
        aviso,
        EXPLICACION,
        reglas.length ? `**Reglas (${reglas.length})**` : "Sin reglas personalizadas. Todo permitido por defecto.",
    ].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_ACL, pag);
    if (paginas) filas.unshift(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🔐 ACL de comandos y salas",
        tituloDibujo: "ACL DE COMANDOS",
        detalle: "Permisos por canal y rol",
        gremio,
        bloques,
        elementos: [filaEditar(), ...pag.items.map(filaRegla)],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Abre la pantalla de ACL editando el panel, con su cabecera dibujada. */
async function mostrarAcl(interaction, pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildAclPanel(interaction.guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

module.exports = { PAGINAS_ACL, OPCIONES_ACL, buildAclPanel, mostrarAcl };
