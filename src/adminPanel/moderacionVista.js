// ⚠️ Vistas V2 de Moderación (#1358): portada por filas con los ajustes y las personas con strikes vigentes (cada una
// con Ver ▸), e historial de strikes en filas paginadas con el desplegable para retirar y el botón de limpiar todo.
// Se conservan los ids de siempre, la paginación y la confirmación con vuelta.
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const moderacion = require("../systems/moderacion");
const { ts, recortar } = require("../core/formato");
const { pantallaAdmin, boton, fila, filaBotones, filaPaginasTexto, paginarFilasAdmin, textoFilaAdmin } = require("./pantallaAdmin");

const PAGINAS_HOME = "paneladmin_mod_home_p_";
const PAGINAS_PERSONA = "paneladmin_mod_p_";
const MAX_PERSONAS = 4;
const MAX_STRIKES = 5;
const PRESUPUESTO_HOME = 1600;
const PRESUPUESTO_PERSONA = 2300;
const ETIQUETA_VER = "Ver ▸";
const ETIQUETA_LIMPIAR = "🧹 Limpiar todos";
const ICONO = { vigente: "🟠", caducado: "⚪", retirado: "✖️" };
const INTRO =
    "El staff avisa con `/avisar`: al avisado le llega un DM y suma un strike. Al cruzar un umbral se avisa a los " +
    "admins con la medida sugerida, pero **el bot no sanciona solo**.";

const opcionStrike = (s) => ({ label: recortar(`#${s.id} · ${s.motivo}`, 100), value: String(s.id) });

function datosPersona(c, medida) {
    const n = Number(c.n) || 0;
    return {
        titulo: `<@${c.userId}> · **${n}** ${n === 1 ? "strike vigente" : "strikes vigentes"}`,
        resumen: medida ? `Umbral alcanzado: ${medida.texto}` : "Toca **Ver ▸** para ver el historial y retirar uno.",
    };
}

function filaConsultar() {
    return fila({
        titulo: "🔎 Consultar a alguien",
        resumen: "Busca sus strikes, retira uno o límpialos",
        boton: boton("paneladmin_mod_consultar", "Abrir ▸", ButtonStyle.Primary),
    });
}

function filaPersona(guildId, c) {
    const datos = datosPersona(c, moderacion.medidaPara(guildId, Number(c.n) || 0));
    return fila({
        ...datos,
        boton: boton(`paneladmin_mod_ver_${c.userId}`, ETIQUETA_VER, ButtonStyle.Secondary),
    });
}

const costePersona = (guildId) => (c) =>
    textoFilaAdmin(datosPersona(c, moderacion.medidaPara(guildId, Number(c.n) || 0))).length + ETIQUETA_VER.length + 1;

function filaUmbrales(a) {
    return fila({
        titulo: "📏 Umbrales y caducidad",
        resumen: [`Cada strike cuenta **${a.caducidadDias}** días`, a.umbrales.map((u) => `**${u.n}** → ${u.texto}`).join(" · ")],
        boton: boton("paneladmin_mod_ajustes", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaStaff(a) {
    return fila({
        titulo: "🛡️ Staff y canal",
        resumen: [
            `Rol de staff: ${a.staffRol ? `<@&${a.staffRol}>` : "ninguno (solo Moderar miembros y admins)"}`,
            `Canal de log: ${a.canalLog ? `<#${a.canalLog}>` : "ninguno"}`,
        ],
        boton: boton("paneladmin_mod_staff", "✏️ Editar", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de ⚠️ Moderación: ajustes y personas con strikes vigentes en filas, con su botón Ver ▸. */
function buildModeracionHome(guildId, { aviso = "", pagina = 0, gremio = "" } = {}) {
    const a = moderacion.ajustes(guildId);
    const con = moderacion.conStrikes(guildId, Date.now(), 1000);
    const pag = paginarFilasAdmin(con, pagina, {
        tamano: MAX_PERSONAS,
        presupuesto: PRESUPUESTO_HOME,
        textoDe: costePersona(guildId),
    });
    const bloques = [aviso, INTRO, ...(con.length ? [] : ["Nadie tiene strikes vigentes."])].filter(Boolean);
    const elementos = [filaConsultar(), ...pag.items.map((c) => filaPersona(guildId, c)), filaUmbrales(a), filaStaff(a)];
    const filas = [
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_HOME, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "moderacion",
        titulo: "## ⚠️ Moderación",
        tituloDibujo: "MODERACIÓN",
        detalle: "Avisos, strikes y ajustes del staff",
        gremio,
        bloques,
        elementos,
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

function datosStrike(s) {
    return {
        titulo: `${ICONO[s.situacion] || "•"} **#${s.id}**`,
        resumen: [`${ts(s.creado, "d")} · por <@${s.staffId}>`, recortar(s.motivo, 300)],
    };
}

const costeStrike = (s) => {
    const opcion = s.estado === "vigente" ? opcionStrike(s).label.length : 0;
    return textoFilaAdmin(datosStrike(s)).length + opcion + 2;
};

/** La fila de un strike del historial (sin botón: se retira con el desplegable de la pantalla). */
const filaStrike = (s) => fila(datosStrike(s));

/** Pantalla V2 del historial de strikes de una persona, paginada, con el select para retirar y limpiar todos. */
function buildModeracionPersona(guildId, userId, { aviso = "", pagina = 0, gremio = "" } = {}) {
    const lista = moderacion.historial(guildId, userId);
    const vigentes = lista.filter((s) => s.situacion === "vigente").length;
    const medida = moderacion.medidaPara(guildId, vigentes);
    const pag = paginarFilasAdmin(lista, pagina, {
        tamano: MAX_STRIKES,
        presupuesto: PRESUPUESTO_PERSONA,
        textoDe: costeStrike,
    });
    const retirables = pag.items.filter((s) => s.estado === "vigente");
    const hayVigentes = lista.some((s) => s.estado === "vigente");
    const bloques = [
        aviso,
        `🔎 **Strikes de <@${userId}>**: **${vigentes}** vigentes${medida ? ` · umbral alcanzado: ${medida.texto}` : ""}.`,
        "🟠 vigente · ⚪ caducado · ✖️ retirado",
        ...(lista.length ? [] : ["Sin avisos."]),
    ].filter(Boolean);
    const filas = [];
    if (retirables.length) {
        filas.push(
            filaBotones(
                new StringSelectMenuBuilder()
                    .setCustomId(`paneladmin_mod_retirar_${userId}`)
                    .setPlaceholder("Retirar un strike")
                    .addOptions(retirables.map(opcionStrike)),
            ),
        );
    }
    filas.push(
        filaBotones(
            boton(`paneladmin_mod_limpiar_${userId}`, ETIQUETA_LIMPIAR, ButtonStyle.Danger, !hayVigentes),
            boton("paneladmin_mod_home", "⚠️ Moderación", ButtonStyle.Secondary),
        ),
    );
    const paginas = filaPaginasTexto(`${PAGINAS_PERSONA}${userId}_`, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "moderacion",
        titulo: "## 🔎 Strikes",
        tituloDibujo: "STRIKES",
        detalle: "Historial de avisos de una persona",
        gremio,
        bloques,
        elementos: pag.items.map(filaStrike),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

module.exports = {
    PAGINAS_HOME,
    PAGINAS_PERSONA,
    ICONO,
    buildModeracionHome,
    buildModeracionPersona,
};
