// 🏆 El mensaje público de un torneo de casino (#525, dibujado en #1019): juego, inscripción, bote y horario, la
// clasificación en directo y el resultado con los premios al terminar, en Components V2 con el podio dibujado, y el
// botón de inscribirse. También el anuncio de cada cambio de fase y la vista para la escena. Solo construye mensajes;
// las reglas están en systems/torneos.js.
const { ButtonStyle } = require("discord.js");
const torneos = require("../systems/torneos");
const repo = require("../repositorios/casino");
const { fmtNumero } = require("../core/formato");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

const COLOR = 0xd4ac0d;
const MAX_LINEAS = 10;
const ESTADO = { inscripcion: "📝 Inscripción abierta", en_curso: "🎰 En juego", terminado: "🏁 Terminado", cancelado: "✖️ Cancelado" };
const MEDALLA = ["🥇", "🥈", "🥉"];

const ts = (ms, estilo = "R") => `<t:${Math.floor(ms / 1000)}:${estilo}>`;
const nombreJuego = (juego) => (juego === "todos" ? "todos los juegos del casino" : juego);
const signo = (n) => `${n > 0 ? "+" : ""}${fmtNumero(n)}`;
const hora = (ms) => new Date(ms).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });

function lineas(t) {
    if (t.estado === "inscripcion") {
        const lista = torneos.inscritos(t.id);
        return lista.length
            ? lista
                  .slice(0, MAX_LINEAS * 2)
                  .map((i) => `<@${i.userId}>`)
                  .join(" · ")
            : "Nadie todavía.";
    }
    if (t.estado === "terminado") {
        const filas = torneos
            .inscritos(t.id)
            .sort((a, b) => a.puesto - b.puesto)
            .slice(0, MAX_LINEAS);
        return filas
            .map(
                (f) =>
                    `${MEDALLA[f.puesto - 1] || `${f.puesto}.`} <@${f.userId}> · ${signo(f.neto)}${f.premio ? ` · **${fmtNumero(f.premio)}** 🪙` : ""}`,
            )
            .join("\n");
    }
    const tabla = torneos.clasificacion(t, Date.now()).slice(0, MAX_LINEAS);
    return tabla.map((f, n) => `${MEDALLA[n] || `${n + 1}.`} <@${f.userId}> · ${signo(f.neto)}`).join("\n") || "Nadie.";
}

function horarioDe(t) {
    if (t.estado === "inscripcion") return `Empieza ${ts(t.empieza, "f")} (${ts(t.empieza)}) y dura hasta ${ts(t.termina, "f")}`;
    if (t.estado === "en_curso") return `Acaba ${ts(t.termina, "f")} (${ts(t.termina)})`;
    return `Jugado del ${ts(t.empieza, "f")} al ${ts(t.termina, "f")}`;
}

function descripcionTorneo(t, conImagen) {
    const premios = torneos.REPARTO.map((p, n) => `${MEDALLA[n]} ${p} %`).join(" · ");
    const bote = conImagen ? "" : ` · 💰 Bote **${fmtNumero(t.bote)}** 🪙`;
    return (
        `🎰 Juego: **${nombreJuego(t.juego)}** · gana quien más gane en neto (premios menos apuestas) durante el torneo.\n` +
        `🎟️ Inscripción **${fmtNumero(t.inscripcion)}** 🪙${bote} · ${premios}\n⏰ ${horarioDe(t)}`
    );
}

/** El mensaje del torneo, según su estado, con su escena dibujada si `conImagen`. */
function mensajeTorneo(t, opciones = {}) {
    const { conImagen = false } = opciones || {};
    const panel = contenedor(COLOR);
    panel.addTextDisplayComponents(texto(`## 🏆 Torneo de casino #${t.id} · ${ESTADO[t.estado]}`));
    panel.addTextDisplayComponents(texto(descripcionTorneo(t, conImagen)));
    const rotulo = t.estado === "inscripcion" ? `Inscritos (${torneos.inscritos(t.id).length})` : "Clasificación";
    panel.addTextDisplayComponents(texto(`**${rotulo}**\n${lineas(t)}`));
    panel.addTextDisplayComponents(texto("-# Solo cuentan las partidas jugadas dentro del horario del torneo."));
    panel.addActionRowComponents(
        fila(
            boton(
                `torneo_inscribir_${t.id}`,
                `🎟️ Inscribirme (${fmtNumero(t.inscripcion)} 🪙)`,
                ButtonStyle.Success,
                t.estado !== "inscripcion",
            ),
        ),
    );
    return v2(panel);
}

/** El anuncio de un cambio de fase (lo que devuelve torneos.avanzar). */
function textoAnuncio(r) {
    const t = r.torneo;
    if (r.paso === "empieza")
        return `🎰 **¡Empieza el torneo de casino #${t.id}!** Juega a ${nombreJuego(t.juego)} hasta ${ts(t.termina, "t")}. Bote: **${fmtNumero(t.bote)}** 🪙.`;
    if (r.paso === "cancelado")
        return `✖️ **Torneo #${t.id} cancelado**: hacían falta al menos ${torneos.MIN_INSCRITOS} inscritos. Se ha devuelto la inscripción.`;
    const ganadores = r.premios
        .filter((p) => p.premio > 0)
        .map((p) => `${MEDALLA[p.puesto - 1] || `${p.puesto}.`} <@${p.userId}> (${signo(p.neto)}) · **${fmtNumero(p.premio)}** 🪙`)
        .join("\n");
    return `🏁 **Ha terminado el torneo de casino #${t.id}.**\n${ganadores}`;
}

/** Lo que le tocaría a cada fila con el bote actual, con el mismo reparto y redondeo que paga los premios. */
function premiosPrevistos(filas, bote) {
    if (!filas.length) return [];
    const tabla = filas.map((f, i) => ({ userId: f.userId, neto: filas.length - i }));
    return torneos.repartir(tabla, bote).map((r) => r.premio);
}

/** Los tres primeros puestos para el podio, según el estado del torneo. */
function filasPodio(t, nombres) {
    if (t.estado === "cancelado") return [];
    const conNombre = (f) => nombres.get(String(f.userId)) || "Jugador";
    if (t.estado === "inscripcion") {
        const filas = torneos.inscritos(t.id).slice(0, 3);
        const premios = premiosPrevistos(filas, t.bote);
        return filas.map((f, n) => ({ userId: f.userId, nombre: conNombre(f), puesto: n + 1, neto: null, premio: premios[n] }));
    }
    if (t.estado === "terminado") {
        return torneos
            .inscritos(t.id)
            .sort((a, b) => a.puesto - b.puesto)
            .slice(0, 3)
            .map((f, n) => ({ userId: f.userId, nombre: conNombre(f), puesto: n + 1, neto: f.neto, premio: f.premio }));
    }
    const filas = torneos.clasificacion(t, Date.now()).slice(0, 3);
    const premios = premiosPrevistos(filas, t.bote);
    return filas.map((f, n) => ({ userId: f.userId, nombre: conNombre(f), puesto: n + 1, neto: f.neto, premio: premios[n] }));
}

function subtituloTorneo(t) {
    const bote = `bote ${fmtNumero(t.bote)}`;
    if (t.estado === "inscripcion") return `${bote} · empieza a las ${hora(t.empieza)} · ${torneos.inscritos(t.id).length} inscritos`;
    if (t.estado === "en_curso") return `${bote} · acaba a las ${hora(t.termina)}`;
    if (t.estado === "terminado") return `${bote} · terminado`;
    return "cancelado · se devolvió la inscripción";
}

/** La vista normalizada para la escena dibujada del torneo. */
function vistaTorneo(t) {
    const filas = filasPodio(t, repo.nombresDe(torneos.inscritos(t.id).map((i) => i.userId)));
    const nombre = t.juego === "todos" ? "todos los juegos" : nombreJuego(t.juego);
    return {
        titulo: `TORNEO DE ${String(nombre).toUpperCase()}`,
        subtitulo: subtituloTorneo(t),
        estado: t.estado,
        bote: t.bote,
        filas,
    };
}

module.exports = { mensajeTorneo, textoAnuncio, vistaTorneo, nombreJuego };
