// 👤 Perfil por secciones que se abren (#1148): portada corta con Progreso y Sobre mí, y una pantalla por
// sección. Las piezas comunes están en `./secciones`; los datos llegan ya calculados desde `ficha.js`.
const { ActionRowBuilder, ButtonStyle, escapeMarkdown } = require("discord.js");
const { boton, texto } = require("../v2Comun");
const { fila, filaTexto, bloque, cabeceraSeccion, indiceSecciones } = require("./secciones");
const { textoCampos } = require("./pantallaV2");
const { fmtNumero } = require("../../core/formato");
const presentaciones = require("../../systems/presentaciones");
const { horasVoz, avisoMesParcial } = require("./vozFormato");

const SECCIONES = {
    progreso: { titulo: "📈 Progreso", etiqueta: "Progreso" },
    sobremi: { titulo: "🙋 Sobre mí", etiqueta: "Sobre mí" },
};
const ABIERTAS = Object.keys(SECCIONES);
const VACIOS = new Set(["Sin racha activa", "Sin recompensa siguiente"]);

function seccionAbierta(seccion) {
    return ABIERTAS.includes(seccion) ? seccion : null;
}

const idSeccion = (viewerId, targetId, seccion = null) =>
    seccion ? `perfil_psec_${viewerId}_${targetId}_${seccion}` : `perfil_psec_${viewerId}_${targetId}`;

/** Añade al customId de un botón el origen `_sec_<seccion>` para que la subpantalla vuelva a esa sección. */
const conOrigen = (id, origen) => (origen ? `${id}_sec_${origen}` : id);

/** La sección de origen que viaja en un customId (`_sec_progreso` o `_sec_sobremi`), o null. */
function origenDeId(id) {
    const m = /_sec_(progreso|sobremi)$/.exec(String(id || ""));
    return m ? m[1] : null;
}

function botonVolverSeccion(viewerId, targetId, origen) {
    const definicion = SECCIONES[origen];
    if (!definicion) return null;
    return boton(idSeccion(viewerId, targetId, origen), `◀ ${definicion.etiqueta}`, ButtonStyle.Secondary);
}

/** Una fila con el botón para volver a la sección de origen; null si no hay origen. */
function filaVolverSeccion(viewerId, targetId, origen) {
    const volver = botonVolverSeccion(viewerId, targetId, origen);
    if (!volver) return null;
    return new ActionRowBuilder().addComponents(volver);
}

function presentacionLimpia(raw, max = null) {
    let s = String(raw ?? "")
        .replace(/\s+/g, " ")
        .trim();
    if (max && s.length > max) s = `${s.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
    return escapeMarkdown(presentaciones.escapar(s));
}

function lineaRecompensa(recompensa, profile) {
    const faltan = Math.max(1, Math.floor(Number(recompensa.nivel) || 0) - Math.floor(Number(profile.nivel) || 0));
    return `LVL ${recompensa.nivel} · <@&${recompensa.roleId}> · faltan **${faltan}** ${faltan === 1 ? "nivel" : "niveles"}`;
}

function lineaVoz(d) {
    const profile = d.datos.profile;
    const mes = d.vozMes || {};
    const aviso = avisoMesParcial(mes.dia, mes.desde);
    return `**${horasVoz(profile.voz_segundos || 0)} h** en total · ` + `**${horasVoz(mes.segundosDelMes || 0)} h** este mes${aviso}`;
}

function lineaRacha(profile) {
    if (!(profile.streak >= 2)) return null;
    const dias = `${profile.streak} ${profile.streak === 1 ? "día" : "días"}`;
    return `🔥 **${dias}** de racha (+${Number(profile.streakBonusPct || 0).toFixed(0)} % XP)`;
}

function resumenProgreso(d) {
    const profile = d.datos.profile;
    const lineas = [];
    if (d.nextReward) lineas.push(`🎯 Próxima recompensa: ${lineaRecompensa(d.nextReward, profile)}`);
    let voz = `🎙️ ${horasVoz(profile.voz_segundos || 0)} h en voz`;
    if (profile.streak >= 2) voz += ` · 🔥 ${profile.streak} ${profile.streak === 1 ? "día" : "días"} de racha`;
    lineas.push(voz);
    return lineas;
}

function resumenSobreMi(d) {
    const lineas = [];
    if (d.presentacion) lineas.push(`💬 «${presentacionLimpia(d.presentacion, 110)}»`);
    if (d.cuenta) lineas.push(`💵 ${fmtNumero(d.cuenta.efectivo)} en mano · 🏦 ${fmtNumero(d.cuenta.banco)} en el banco`);
    return lineas;
}

function elementosPortada(d) {
    return indiceSecciones({
        intro: d.propio ? "Elige qué parte de tu perfil quieres ver." : "Elige qué parte de su perfil quieres ver.",
        entradas: [
            { id: "progreso", titulo: SECCIONES.progreso.titulo, resumen: resumenProgreso(d) },
            { id: "sobremi", titulo: SECCIONES.sobremi.titulo, resumen: resumenSobreMi(d) },
        ],
        customIdDe: (entrada) => idSeccion(d.viewerId, d.targetId, entrada.id),
    });
}

function filaRecompensa(d) {
    const botonRangos = boton(conOrigen(`perfil_recompensas_${d.viewerId}_${d.targetId}`, "progreso"), "🎭 Rangos", ButtonStyle.Secondary);
    if (!d.nextReward) {
        return fila({
            titulo: "🎭 Rangos",
            resumen: "Mira tu rango actual y los siguientes.",
            boton: botonRangos,
        });
    }
    const resumen = [lineaRecompensa(d.nextReward, d.datos.profile)];
    if (d.nextReward.descripcion) resumen.push(d.nextReward.descripcion);
    return fila({ titulo: "🎯 Próxima recompensa", resumen, boton: botonRangos });
}

function filaVoz(d) {
    const resumen = [lineaVoz(d)];
    const racha = lineaRacha(d.datos.profile);
    if (racha) resumen.push(racha);
    return fila({
        titulo: "🎙️ Voz",
        resumen,
        boton: boton(conOrigen(`perfil_records_${d.viewerId}_${d.targetId}`, "progreso"), "📊 Récords", ButtonStyle.Secondary),
    });
}

function elementosProgreso(d) {
    const cabecera = cabeceraSeccion({
        titulo: SECCIONES.progreso.titulo,
        customId: idSeccion(d.viewerId, d.targetId),
    });
    const detalles = fila({
        titulo: "📊 Más detalles",
        resumen: "Nivel, XP, logros y estadísticas completas.",
        boton: boton(conOrigen(`perfil_masdetalles_${d.viewerId}_${d.targetId}`, "progreso"), "📊 Más detalles", ButtonStyle.Secondary),
    });
    const comparar = fila({
        titulo: "⚖️ Comparar",
        resumen: d.propio ? "Compara tu perfil con otra persona." : "Compara su perfil con otra persona.",
        boton: boton(conOrigen(`perfil_comparar_${d.viewerId}_${d.targetId}`, "progreso"), "⚖️ Comparar", ButtonStyle.Secondary),
    });
    return [cabecera, filaRecompensa(d), filaVoz(d), detalles, comparar];
}

function filaPresentacion(d) {
    const editar = d.propio ? boton(conOrigen(`presentacion_editar_${d.viewerId}`, "sobremi"), "✏️ Editar", ButtonStyle.Secondary) : null;
    if (d.presentacion) {
        return filaTexto(`*«${presentacionLimpia(d.presentacion)}»*`, editar);
    }
    if (d.propio) return filaTexto("-# Sin presentación", editar);
    return null;
}

function bloquePremios(d) {
    if (!d.cuenta || !d.premios || !(d.premios.total > 0)) return null;
    const fecha = d.premios.ultimo ? Math.floor(new Date(d.premios.ultimo).getTime() / 1000) : null;
    const cola = fecha ? ` · último el <t:${fecha}:D>` : "";
    return bloque("🏆 Premios semanales", `**${d.premios.total}** en total${cola}`);
}

function elementosSobreMi(d) {
    const elementos = [cabeceraSeccion({ titulo: SECCIONES.sobremi.titulo, customId: idSeccion(d.viewerId, d.targetId) })];
    const presentacion = filaPresentacion(d);
    if (presentacion) elementos.push(presentacion);
    if (d.cuenta) {
        elementos.push(
            bloque("💵 Efectivo", `**${fmtNumero(d.cuenta.efectivo)}** 🪙 en mano`),
            bloque("🏦 Banco", `**${fmtNumero(d.cuenta.banco)}** 🪙 en el banco`),
        );
        const premios = bloquePremios(d);
        if (premios) elementos.push(premios);
        elementos.push(
            fila({
                titulo: "💰 Economía",
                resumen: d.propio ? "Movimientos, patrimonio y tu cartera." : "Movimientos, patrimonio y su cartera.",
                boton: boton(`perfil_eco_${d.viewerId}_${d.targetId}_ver`, "💰 Ver", ButtonStyle.Secondary),
            }),
        );
    }
    if (d.plexVisible) {
        elementos.push(
            fila({
                titulo: "🍿 Plex",
                resumen: d.propio
                    ? "Tu historial de películas y series, logros y trofeos."
                    : "Su historial de películas y series, logros y trofeos.",
                boton: boton(conOrigen(`perfil_plex_${d.viewerId}_${d.targetId}`, "sobremi"), "🍿 Plex", ButtonStyle.Secondary),
            }),
        );
    }
    return elementos;
}

function campoConDato(campo) {
    return Boolean(campo && campo.value && !VACIOS.has(String(campo.value).trim()));
}

function bloqueRespaldo(d) {
    const campos = [...d.datos.campos, ...d.extraCampos].filter(campoConDato);
    const partes = [d.datos.titulo, d.datos.descripcion, textoCampos(campos)].filter(Boolean);
    return texto(partes.join("\n\n"));
}

/** Elementos de la pantalla de 👤 Perfil: respaldo sin imagen, aviso y portada o sección abierta. */
function elementosPerfil(d) {
    const elementos = [];
    if (d.sinDibujo) elementos.push(bloqueRespaldo(d));
    if (d.aviso) elementos.push(texto(d.aviso));
    if (d.seccion === "progreso") elementos.push(...elementosProgreso(d));
    else if (d.seccion === "sobremi") elementos.push(...elementosSobreMi(d));
    else elementos.push(...elementosPortada(d));
    return elementos;
}

module.exports = {
    SECCIONES,
    ABIERTAS,
    seccionAbierta,
    idSeccion,
    conOrigen,
    origenDeId,
    botonVolverSeccion,
    filaVolverSeccion,
    presentacionLimpia,
    elementosPerfil,
};
