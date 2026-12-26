// 📋 Cola privada del panel /voz (#965): lecturas en espera y ⏭️ Saltar sobre una lectura concreta.
const { efimero } = require("../../discord/respuestas");
const { esAdmin } = require("../../core/permisos");
const tts = require("../../systems/tts");
const { SIN_MENCIONES, contenedor, privadoV2, texto, separador, fila, boton, recortar } = require("../../panelSonidos/v2");
const { COLOR_AZUL, IDS, MAX_COLA, MAX_AUTOR, MAX_TEXTO_COLA } = require("./constantes");
const { limpio } = require("./comun");

const AVISO_SIN_LECTURA = "Esa lectura ya no está en la cola.";
const AVISO_PROHIBIDO = "⛔ Solo quien pidió esa lectura o un admin puede saltarla.";
const CABECERA = "📋 **Cola de lecturas**\nSe leen de una en una. ⏭️ Saltar quita esa lectura (solo quien la pidió o un admin).";

function linea(lectura, indice) {
    const autor = recortar(limpio(lectura.autor || "alguien"), MAX_AUTOR);
    const contenido = recortar(
        limpio(
            String(lectura.texto ?? "")
                .replace(/\s+/g, " ")
                .trim(),
        ),
        MAX_TEXTO_COLA,
    );
    const hablando = lectura.estado === "hablando" ? " ▶️" : "";
    return `${indice + 1}. **${autor}** — ${contenido}${hablando}`;
}

/** Pantalla privada V2 de la cola; si hay muchas lecturas, muestra las primeras sin pasar de los límites. */
function pantallaCola(guildId, deps = {}) {
    const lecturas = (deps.tts || tts).listar(guildId);
    const hijos = [texto(CABECERA), separador()];
    if (!lecturas.length) {
        hijos.push(texto("No hay lecturas en cola."));
        return privadoV2({ components: [contenedor(COLOR_AZUL, ...hijos)], allowedMentions: SIN_MENCIONES });
    }
    const visibles = lecturas.slice(0, MAX_COLA);
    hijos.push(texto(visibles.map(linea).join("\n")));
    const botones = visibles.map((l, i) => boton(`${IDS.saltar}${l.id}`, `⏭️ Saltar ${i + 1}`));
    for (let i = 0; i < botones.length; i += 5) hijos.push(fila(...botones.slice(i, i + 5)));
    if (lecturas.length > visibles.length) hijos.push(texto("Hay más lecturas esperando; vuelve a abrir 📋 Cola."));
    return privadoV2({ components: [contenedor(COLOR_AZUL, ...hijos)], allowedMentions: SIN_MENCIONES });
}

/** ⏭️ Salta la lectura por id si quien pulsa la pidió o es admin; el permiso se comprueba en cada pulsación. */
function saltar(interaction, id, deps = {}) {
    const guildId = interaction.guildId;
    const sistema = deps.tts || tts;
    const lectura = sistema.listar(guildId).find((l) => String(l.id) === String(id));
    if (!lectura) return interaction.reply(efimero(AVISO_SIN_LECTURA));
    const propia = lectura.usuarioId && String(lectura.usuarioId) === String(interaction.user?.id ?? "");
    if (!propia && !(deps.esAdmin || esAdmin)(interaction)) return interaction.reply(efimero(AVISO_PROHIBIDO));
    if (!sistema.pararLectura(guildId, lectura.id)) return interaction.reply(efimero(AVISO_SIN_LECTURA));
    return interaction.update(pantallaCola(guildId, deps));
}

module.exports = { AVISO_SIN_LECTURA, AVISO_PROHIBIDO, pantallaCola, saltar };
