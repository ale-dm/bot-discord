// 🧠 Vistas V2 de Panel admin → Config Global → Duende → Perfiles (#1355): lista en filas con Ver / editar,
// ficha legible por secciones y paginada sin recortes, selector, confirmación de borrado y resultados con vuelta.
const { ButtonStyle, StringSelectMenuBuilder, UserSelectMenuBuilder } = require("discord.js");
const perfiles = require("../systems/duende/perfiles");
const { buildPersonProfileText } = require("../systems/duende/personas");
const apodos = require("../systems/apodos");
const { recortar } = require("../core/formato");
const { paginaDeLista, paginaDeTexto } = require("../paneles/menuPaginado");
const {
    COLOR_ERROR,
    COLOR_NEUTRO,
    COLOR_AVISO,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginas,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const P = "paneladmin_perfiles_";
const PAGINAS_PERFILES = `${P}home_p_`;
const PAGINAS_SELECTOR = `${P}pick_p_`;
const MAX_PERFILES_PAGINA = 6;
const PRESUPUESTO_LISTA = 2200;
const PRESUPUESTO_FICHA = 2300;
const MAX_NOMBRE_LISTA = 80;

const INTRO_PERFILES =
    "Lo que el Duende sabe de cada persona y usa para decidir cómo tratarla cuando habla con ella o se habla de ella. " +
    "Pulsa **Ver ▸** para abrir su ficha y cambiarla.\n" +
    "*Sin vincular*: perfil antiguo guardado por username; se vincula solo en cuanto esa persona habla con el Duende " +
    "(o poniéndole el Discord ID al editarlo).";

const quienDe = (p) => (p.discordId ? `<@${p.discordId}>` : `\`${p.username || "sin username"}\` *(sin vincular)*`);

function datosPerfil(p) {
    const nombre = String(p.name || "(sin nombre)");
    const corto = recortar(nombre, MAX_NOMBRE_LISTA);
    const recortado = nombre.length > MAX_NOMBRE_LISTA;
    const desc = p.description ? `${p.description.length} car.` : "sin descripción";
    const resumen = [`${quienDe(p)} · ${desc} · ${p.notas.length} notas`];
    if (recortado) resumen.push("⚠️ Nombre recortado en la lista; pulsa **Ver ▸** para leerlo entero.");
    return { titulo: `🧠 ${corto}`, resumen, recortado };
}

const textoFilaPerfil = (p) => textoFilaAdmin(datosPerfil(p));
const OPCIONES_LISTA_PERFILES = {
    tamano: MAX_PERFILES_PAGINA,
    presupuesto: PRESUPUESTO_LISTA,
    textoDe: textoFilaPerfil,
};

const filaPerfil = (p) => {
    const datos = datosPerfil(p);
    return fila({
        titulo: datos.titulo,
        resumen: datos.resumen,
        boton: boton(`${P}ver_${p.id}`, "Ver ▸", ButtonStyle.Secondary),
    });
};

/** Pantalla V2 de perfiles: una fila por perfil con Ver ▸, paginada, y vuelta a Duende. */
function buildPerfilesHome(pagina = 0, { aviso = "", gremio = "" } = {}) {
    const lista = perfiles.listarPerfiles();
    const pag = paginarFilasAdmin(lista, pagina, OPCIONES_LISTA_PERFILES);
    const bloques = [aviso, INTRO_PERFILES, ...(lista.length ? [] : ["No hay perfiles todavía."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton(`${P}elegir`, "🔎 Elegir en lista", ButtonStyle.Secondary),
            boton(`${P}home`, "🔄 Refrescar", ButtonStyle.Success),
            boton("paneladmin_cfg_duende", "◀ Duende", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_PERFILES, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🧠 Perfiles del Duende",
        tituloDibujo: "PERFILES DEL DUENDE",
        detalle: "Lo que el Duende sabe de cada persona",
        gremio,
        bloques,
        elementos: pag.items.map(filaPerfil),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Selector de perfil existente (con menú y paginación) o de cualquier persona del servidor. */
function buildSelector(pagina = 0, { gremio = "" } = {}) {
    const lista = perfiles.listarPerfiles();
    const pag = paginaDeLista(lista, pagina);
    const filas = [];
    if (lista.length) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`${P}pick`)
            .setPlaceholder("Perfiles que ya existen")
            .addOptions(
                pag.items.map((p) => ({
                    label: recortar(p.name, 100),
                    description: recortar(
                        `${p.username || "sin username"}${p.discordId ? "" : " · sin vincular"} · ${p.notas.length} notas`,
                        100,
                    ),
                    value: String(p.id),
                })),
            );
        filas.push(filaBotones(menu));
        const paginas = filaPaginas(PAGINAS_SELECTOR, pag);
        if (paginas) filas.push(paginas);
    }
    const selectorPersona = new UserSelectMenuBuilder()
        .setCustomId(`${P}user`)
        .setPlaceholder("…o cualquier persona del servidor (crea su perfil)")
        .setMaxValues(1);
    filas.push(filaBotones(selectorPersona));
    filas.push(filaBotones(boton(`${P}home`, "◀ Perfiles", ButtonStyle.Secondary)));
    const indicacion = `Elige de quién ver el perfil.${
        pag.paginas > 1 ? " (La primera lista va por páginas: usa ◀ / ▶ o la segunda lista.)" : ""
    }`;
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🧠 Perfiles del Duende",
        sinDibujo: true,
        gremio,
        bloques: lista.length ? [indicacion] : ["No hay perfiles todavía. Elige a cualquier persona para crear su perfil."],
        filas,
    });
}

function cuerpoFicha(p, guildId) {
    const apodosDe = p.discordId ? apodos.porPersona(guildId).find((a) => a.discordId === p.discordId) : null;
    const textoApodos = apodosDe
        ? [apodosDe.nombre && `**${apodosDe.nombre}**`, ...apodosDe.apodos].filter(Boolean).join(", ") || "—"
        : "—";
    const desc = p.description || "*(sin descripción)*";
    const notas = p.notas.length ? p.notas.map((n, i) => `${i + 1}. ${n}`).join("\n") : "*(sin notas)*";
    return [
        `### 👤 Nombre\n${p.name}`,
        `### 📝 Descripción\n${desc}`,
        `### 🏷️ Apodos (se editan en 🏷️ Apodos)\n${textoApodos}`,
        `### 🗒️ Notas (${p.notas.length})\n${notas}`,
    ].join("\n\n");
}

function infoFicha(p) {
    const textoModelo = buildPersonProfileText(p);
    const recortado = textoModelo.length > perfiles.MAX_PERFIL_PROMPT;
    const discord = p.discordId ? `<@${p.discordId}> · \`${p.discordId}\`` : "⚠️ Sin vincular";
    const username = p.username ? `\`${p.username}\`` : "—";
    const modelo =
        `**Lo que recibe el Duende** ${textoModelo.length.toLocaleString("es")} de ` +
        `${perfiles.MAX_PERFIL_PROMPT.toLocaleString("es")} caracteres` +
        (recortado ? " ⚠️ **se corta**: lo que pase de ahí no lo ve (las notas van al final, son lo primero que se pierde)." : ".");
    const partes = [
        `**Discord** ${discord}`,
        `**Username** ${username}`,
        `**Perfil** #${p.id}${p.actualizadoEn ? " · actualizado" : ""}`,
        modelo,
    ];
    return { texto: partes.join("\n"), recortado };
}

/** Ficha V2 de un perfil: datos, secciones legibles paginadas sin recortes y acciones con vuelta. */
function buildFicha(p, guildId, { aviso = null, pagina = 0, gremio = "" } = {}) {
    const info = infoFicha(p);
    const pag = paginaDeTexto(cuerpoFicha(p, guildId), PRESUPUESTO_FICHA, pagina);
    const nombre = String(p.name || "(sin nombre)");
    const corto = recortar(nombre, MAX_NOMBRE_LISTA);
    const bloques = [
        aviso,
        nombre.length > MAX_NOMBRE_LISTA ? "⚠️ Nombre recortado en el título; abajo va entero." : "",
        info.texto,
        pag.texto,
    ].filter(Boolean);
    const filas = [
        filaBotones(
            boton(`${P}editar_${p.id}`, "✏️ Editar todo", ButtonStyle.Primary),
            boton(`${P}notas_${p.id}`, "🧹 Borrar notas", ButtonStyle.Secondary, !p.notas.length),
            boton(`${P}borrar_${p.id}`, "🗑️ Borrar perfil", ButtonStyle.Danger),
            boton(`${P}elegir_otro`, "◀ Otra persona", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(`${P}pagina_${p.id}_`, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: `## 🧠 Perfil de ${corto}`,
        tituloDibujo: "PERFIL DEL DUENDE",
        detalle: "Lo que el Duende sabe de esta persona",
        gremio,
        bloques,
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
        ...(info.recortado ? { color: COLOR_AVISO } : {}),
    });
}

const buildConfirmBorrar = (p, gremio = "") =>
    pantallaConfirmacionAdmin({
        titulo: "¿Borrar el perfil?",
        detalle: `¿Borrar el perfil entero de **${p.name}** (descripción y ${p.notas.length} notas)? No se puede deshacer (queda copia en la auditoría).`,
        confirmarId: `${P}borrarok_${p.id}`,
        confirmarEtiqueta: "🗑️ Sí, borrar todo",
        cancelarId: `${P}volver_${p.id}`,
        cancelarEtiqueta: "❌ Cancelar",
        volverId: `${P}home`,
        volverEtiqueta: "◀ Perfiles",
        gremio,
    });

const buildResultadoBorrado = (p, gremio = "") =>
    pantallaResultadoAdmin({
        titulo: "🗑️ Perfil borrado",
        detalle: `Borrado el perfil de **${p.name}**.`,
        color: COLOR_NEUTRO,
        volverId: `${P}home`,
        volverEtiqueta: "◀ Perfiles",
        gremio,
    });

const buildAvisoPerfil = (mensaje, gremio = "") =>
    pantallaResultadoAdmin({
        titulo: mensaje,
        detalle: "",
        color: COLOR_ERROR,
        volverId: `${P}home`,
        volverEtiqueta: "◀ Perfiles",
        gremio,
    });

module.exports = {
    P,
    PAGINAS_PERFILES,
    PAGINAS_SELECTOR,
    OPCIONES_LISTA_PERFILES,
    datosPerfil,
    buildPerfilesHome,
    buildSelector,
    buildFicha,
    buildConfirmBorrar,
    buildResultadoBorrado,
    buildAvisoPerfil,
};
