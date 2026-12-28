// 🏇 El mensaje de una carrera (#535, dibujado en #1018): los 6 caballos con su cuota y lo apostado a cada uno, un
// botón por caballo para apostar, los fotogramas de la carrera (la pista con cada caballo avanzando) y el resultado
// con quién ha cobrado. También el formulario de la apuesta. Solo construye mensajes; las reglas están en
// systems/carreras.js.
const { ActionRowBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const carreras = require("../systems/carreras");
const { fmtNumero } = require("../core/formato");
const { boton, contenedor, separador, texto, v2 } = require("./v2Comun");

const COLOR = 0x3f8a3a;
const META = 20;
const FOTOGRAMAS = 5;
const MAX_TEXTO = 4000;

const ts = (ms, estilo = "R") => `<t:${Math.floor(ms / 1000)}:${estilo}>`;
const cuota = (n) => String(n).replace(".", ",");

/** Lo apostado a cada caballo (número de apuestas y monedas). */
function apostadoPorCaballo(c) {
    const totales = c.corredores.map(() => ({ n: 0, monedas: 0 }));
    for (const a of carreras.apuestas(c.id)) {
        totales[a.corredor].n++;
        totales[a.corredor].monedas += a.cantidad;
    }
    return totales;
}

/**
 * Las posiciones de cada caballo en cada fotograma (de 0 a la meta). El ganador ya decidido es el único que llega a la meta en
 * el último. `azar` se inyecta en los tests.
 */
function fotogramas(ganador, numero = 6, azar = Math.random) {
    const pos = Array.from({ length: numero }, () => 0);
    const salida = [];
    for (let f = 1; f <= FOTOGRAMAS; f++) {
        for (let i = 0; i < numero; i++) pos[i] = Math.min(META - 1, pos[i] + 1 + Math.floor(azar() * 4));
        if (f === FOTOGRAMAS) pos[ganador] = META;
        salida.push([...pos]);
    }
    return salida;
}

function pista(c, posiciones) {
    return c.corredores
        .map((cab, i) => {
            const p = posiciones[i];
            return `\`${"·".repeat(p)}${cab.emoji}${" ".repeat(META - p)}\`🏁 ${cab.nombre}`;
        })
        .join("\n");
}

function lineasCaballos(c) {
    const totales = apostadoPorCaballo(c);
    return c.corredores
        .map((cab, i) => {
            const t = totales[i];
            const marca = c.estado === "resuelta" && c.ganador === i ? " 🏆" : "";
            return `${cab.emoji} **${cab.nombre}** · ×${cuota(cab.cuota)} · ${t.n} ${t.n === 1 ? "apuesta" : "apuestas"} (${fmtNumero(t.monedas)} 🪙)${marca}`;
        })
        .join("\n");
}

/** Une una lista de textos dentro de `max` caracteres; si no caben todos, recorta con «…y N más». */
function recortarLista(textos, max, sep = "\n") {
    if (!textos.length) return "";
    const cola = (n) => `…y ${n} más`;
    let actual = "";
    for (let i = 0; i < textos.length; i++) {
        const resto = textos.length - i - 1;
        const base = i === 0 ? textos[i] : `${actual}${sep}${textos[i]}`;
        const candidato = resto > 0 ? `${base}${sep}${cola(resto)}` : base;
        if (candidato.length <= max) {
            actual = base;
            continue;
        }
        if (i === 0) return cola(textos.length);
        return `${actual}${sep}${cola(textos.length - i)}`;
    }
    return actual;
}

function descripcionCarrera(c, posiciones, ganadores, conImagen, maxTexto = MAX_TEXTO) {
    const { maxApuesta } = carreras.ajustes(c.guildId);
    if (posiciones) return conImagen ? null : `🏁 **¡Ya corren!**\n\n${pista(c, posiciones)}`;
    if (c.estado === "resuelta") {
        const g = c.corredores[c.ganador];
        const base = `🏆 **Ha ganado ${g.emoji} ${g.nombre}** (×${cuota(g.cuota)})\n\n${lineasCaballos(c)}`;
        const lista = (ganadores || []).map((x) => `<@${x.userId}> · **${fmtNumero(x.premio)}** 🪙`);
        if (!lista.length) return base;
        const prefijo = "\n\n💰 Cobran:\n";
        const hueco = Math.max(0, maxTexto - base.length - prefijo.length);
        return `${base}${prefijo}${recortarLista(lista, hueco, "\n")}`;
    }
    return (
        `Sale ${ts(c.empieza, "t")} (${ts(c.empieza)}). Apuesta a un caballo (uno por carrera, de ${carreras.MIN_APUESTA} a ` +
        `${fmtNumero(maxApuesta)} 🪙): si gana, cobras lo apostado × su cuota.\n\n${lineasCaballos(c)}`
    );
}

function filasCaballos(c) {
    const botones = c.corredores.map((cab, i) =>
        boton(`carrera_apostar_${c.id}_${i}`, `${cab.nombre} ×${cuota(cab.cuota)}`, ButtonStyle.Primary).setEmoji(cab.emoji),
    );
    return [new ActionRowBuilder().addComponents(botones.slice(0, 3)), new ActionRowBuilder().addComponents(botones.slice(3))];
}

/** El mensaje de la carrera: abierta (con los botones de apostar), corriéndose (con `posiciones`) o resuelta. */
function mensajeCarrera(c, posiciones = null, ganadores = null, opciones = {}) {
    const { conImagen = false, historial = null } = opciones;
    const panel = contenedor(COLOR);
    const titulo = `## 🏇 Carrera #${c.id}`;
    panel.addTextDisplayComponents(texto(titulo));
    const maxDescripcion = MAX_TEXTO - titulo.length - (historial ? historial.length : 0);
    const descripcion = descripcionCarrera(c, posiciones, ganadores, conImagen, maxDescripcion);
    if (descripcion) panel.addTextDisplayComponents(texto(descripcion));
    if (historial) {
        panel.addSeparatorComponents(separador());
        panel.addTextDisplayComponents(texto(historial));
    }
    const abierta = c.estado === "abierta" && !posiciones;
    if (abierta) for (const fila of filasCaballos(c)) panel.addActionRowComponents(fila);
    return v2(panel);
}

/** Vista para la escena dibujada de la carrera (sin revelar el ganador durante la animación). */
function vistaEscena(c, posiciones = null, opciones = {}) {
    const corredores = c.corredores.map((x) => ({ nombre: x.nombre, cuota: x.cuota }));
    if (Array.isArray(posiciones)) {
        const ganador = Number.isInteger(opciones.ganador) && opciones.ganador >= 0 ? opciones.ganador : null;
        return { corredores, posiciones, ganador, total: META };
    }
    if (c.estado === "resuelta") {
        const finales = c.corredores.map((_, i) => (i === c.ganador ? META : 8 + ((i * 3 + 1) % 9)));
        return { corredores, posiciones: finales, ganador: c.ganador, total: META };
    }
    return { corredores, posiciones: c.corredores.map(() => 0), ganador: null, total: META };
}

/** El formulario de apostar a un caballo. */
function modalApuesta(c, corredor) {
    const cab = c.corredores[corredor];
    return new ModalBuilder()
        .setCustomId(`carrera_modal_${c.id}_${corredor}`)
        .setTitle(`🏇 ${cab.nombre} ×${cuota(cab.cuota)}`.slice(0, 45))
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId("cantidad")
                    .setLabel(`Cuánto apuestas (${carreras.MIN_APUESTA} a ${fmtNumero(carreras.ajustes(c.guildId).maxApuesta)})`)
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(9)
                    .setRequired(true),
            ),
        );
}

module.exports = { mensajeCarrera, vistaEscena, modalApuesta, fotogramas, recortarLista, META, FOTOGRAMAS };
